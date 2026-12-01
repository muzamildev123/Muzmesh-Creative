#!/usr/bin/env python3
"""Prepare a private restore for the existing Notion-imported Sales prospects."""

import argparse
import json
import os
from pathlib import Path
import re
from urllib.parse import urlsplit


QUESTIONS = ("Clear problem", "Decision-maker", "Interested")
ID_PATTERN = re.compile(r"([0-9a-f]{32})(?=$|/)", re.I)
DRAFT_HEADING = re.compile(r"^#{1,3}[ \t]+First email draft[ \t]*$", re.M | re.I)
LINK_PATTERN = re.compile(r"\[([^\]]+)\]\([^\s)]+\)")


def notion_id(url):
    match = ID_PATTERN.search(urlsplit(url).path.replace("-", ""))
    if not match:
        raise ValueError("A Notion page is missing its stable ID.")
    return match.group(1).lower()


def text(row, field):
    value = row.get(field)
    return value.strip() if isinstance(value, str) else ""


def https(value):
    if not value or re.search(r"\s", value):
        return ""
    if value.startswith("http://"):
        value = "https://" + value[7:]
    elif "://" not in value:
        value = "https://" + value
    url = urlsplit(value)
    return value if url.scheme == "https" and url.hostname and "." in url.hostname else ""


def draft_from_page(page):
    content = re.search(r"<content>([\s\S]*?)</content>", text(page, "text"))
    if not content:
        return None
    heading = DRAFT_HEADING.search(content[1])
    if not heading:
        return None
    draft = re.split(r"^#{1,3}\s", content[1][heading.end():], maxsplit=1, flags=re.M)[0]
    draft = re.sub(r"<br\s*/?>", "\n", draft, flags=re.I)
    draft = LINK_PATTERN.sub(r"\1", draft)
    blocks = [p.strip() for p in re.split(r"\n\s*\n", draft) if p.strip()]
    if not blocks:
        return None
    subject = ""
    first = re.sub(r"[*_\x60]", "", blocks[0])
    if len(blocks) > 1 and len(first) <= 90 and (first.startswith("Subject:") or not re.search(r"[.?!]$", first)):
        subject = first.removeprefix("Subject:").strip()
        blocks.pop(0)
    return {"subject": subject, "body": "\n\n".join(blocks)}


def records(folder):
    source = json.loads((folder / "sales-prospects.json").read_text())
    drafts = {}
    for path in sorted(folder.glob("sales-prospects-pages-*.json")):
        for page in json.loads(path.read_text()):
            draft = draft_from_page(page)
            if draft:
                drafts[notion_id(page["url"])] = draft

    seen = set()
    for row in source["allRows"]["results"]:
        key = notion_id(row["url"])
        if key in seen:
            raise ValueError("The backup contains a duplicate prospect.")
        seen.add(key)
        email = text(row, "Email")
        social = https(text(row, "Social"))
        if "@" not in email:
            social = social or https(email)
            email = ""
        details = {
            "type": text(row, "Lead type"),
            "rel": text(row, "Relationship"),
            "context": text(row, "Project context"),
            "next": text(row, "Next step"),
            "notes": text(row, "Reply / notes"),
            "email": email,
            "site": https(text(row, "Webstie links")),
            "social": social,
            "last": text(row, "date:Last contact:start")[:10],
            "pick": text(row, "Picked for Today") == "__YES__",
            "ans": {q: text(row, q) for q in QUESTIONS if text(row, q)},
        }
        if key in drafts:
            details["draft"] = drafts[key]
        yield {"key": key, "follow": text(row, "date:Follow-up:start")[:10] or None, "details": details}


def sql_for(rows):
    payload = json.dumps(rows, ensure_ascii=True).replace("'", "''")
    return f"""
begin;
create temporary table sales_restore on commit drop as
select * from jsonb_to_recordset('{payload}'::jsonb)
  as backup(key text, follow date, details jsonb);
lock table public.workspace_entries in share row exclusive mode;
do $$
begin
  if (select count(*) from sales_restore) = 0 or exists (
    select backup.key
    from sales_restore backup
    left join public.workspace_entries entry on entry.tool = 'sales'
      and substring(replace(lower(entry.external_id), '-', '') from '[0-9a-f]{{32}}$') = backup.key
    group by backup.key
    having count(entry.id) <> 1
  ) then
    raise exception 'Sales restore could not match every backup row to exactly one existing prospect.';
  end if;
end;
$$;
with restored as (
  update public.workspace_entries entry
    set sales_details = backup.details,
        due_on = coalesce(entry.due_on, backup.follow)
    from sales_restore backup
    where entry.tool = 'sales' and entry.sales_details = '{{}}'::jsonb
      and substring(replace(lower(entry.external_id), '-', '') from '[0-9a-f]{{32}}$') = backup.key
    returning entry.id
)
select count(*) as restored from restored;
commit;
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("backup_dir", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    if any((parent / ".git").exists() for parent in args.output.resolve().parents):
        parser.error("Write the private restore outside Git checkouts.")
    rows = list(records(args.backup_dir))
    with open(args.output, "x", encoding="utf-8", opener=lambda path, flags: os.open(path, flags, 0o600)) as out:
        out.write(sql_for(rows))
    print(f"Prepared {len(rows)} prospects and {sum('draft' in row['details'] for row in rows)} email drafts.")


if __name__ == "__main__":
    main()

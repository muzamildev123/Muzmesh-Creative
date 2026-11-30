const demoTitle = 'MuzMesh Outreach Inbox · Demo';
const allowedLeads = new Set(['northline', 'fern', 'fieldwork']);

async function notion(path, token, options = {}) {
  const response = await fetch('https://api.notion.com/v1/' + path, {
    ...options,
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
      'Notion-Version': '2025-09-03'
    }
  });
  if (!response.ok) throw new Error('Notion replied with ' + response.status);
  return response.json();
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const token = process.env.OUTREACH_DEMO_NOTION_TOKEN;
  const pageId = process.env.OUTREACH_DEMO_NOTION_PAGE_ID;
  if (!token || !pageId) return res.status(404).json({ mode: 'browser-demo' });

  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method unavailable.' });
  }

  const lead = req.body?.lead;
  if (req.method === 'POST' && !allowedLeads.has(lead)) {
    return res.status(400).json({ error: 'Choose a sample lead.' });
  }

  try {
    const page = await notion('pages/' + encodeURIComponent(pageId), token);
    const title = Object.values(page.properties).find(property => property.type === 'title');
    if (title?.title.map(part => part.plain_text).join('') !== demoTitle) {
      return res.status(409).json({ error: 'A dedicated Notion demo page is required.' });
    }

    const blocks = await notion('blocks/' + encodeURIComponent(pageId) + '/children', token);
    const demoBlocks = new Map();
    for (const block of blocks.results) {
      const todo = block.to_do;
      if (!todo) continue;
      const id = todo.rich_text.map(part => part.plain_text).join('');
      if (allowedLeads.has(id)) demoBlocks.set(id, block);
    }
    if (demoBlocks.size !== allowedLeads.size) {
      return res.status(409).json({ error: 'The Notion demo page is missing sample checkboxes.' });
    }

    if (req.method === 'POST') {
      const block = demoBlocks.get(lead);
      if (!block.to_do.checked) {
        await notion('blocks/' + block.id, token, {
          method: 'PATCH',
          body: JSON.stringify({ to_do: { checked: true } })
        });
        block.to_do.checked = true;
      }
    }
    const contacted = [...demoBlocks].filter(([, block]) => block.to_do.checked).map(([id]) => id);
    return res.status(200).json({ mode: 'notion-demo', contacted });
  } catch (error) {
    console.error('Outreach Notion demo:', error.message);
    return res.status(502).json({ error: 'The demo could not reach its Notion test page.' });
  }
};

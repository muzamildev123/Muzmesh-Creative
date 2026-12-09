export function createPromptSampler() {
  let active
  function request(prompt, { signal } = {}, json = false) {
    if (active || signal?.aborted) return Promise.reject({ code: 'cancelled' })

    const dialog = document.createElement('dialog')
    dialog.className = 'callout calendar-prompt'
    dialog.setAttribute('aria-labelledby', 'calendar-prompt-title')
    dialog.innerHTML = `
      <form>
        <span class="label">Write with Claude</span>
        <h2 class="cur" id="calendar-prompt-title">Copy the prompt. Paste the reply.</h2>
        <p class="note">Use your team’s Claude chat for the draft. Return here to add the reply to the calendar.</p>
        <label class="field"><span class="micro">Prompt</span><textarea class="in" name="prompt" readonly></textarea></label>
        <div class="prompt-actions">
          <button class="btn sm" type="button" data-copy>Copy prompt</button>
          <a class="btn sm" href="https://claude.ai/new" target="_blank" rel="noopener noreferrer">Open Claude</a>
          <span class="note" data-copied role="status"></span>
        </div>
        <label class="field"><span class="micro">Claude reply</span><textarea class="in" name="reply" required></textarea></label>
        <p class="note" data-error role="alert" hidden></p>
        <div class="prompt-actions">
          <button class="btn sm" type="button" data-cancel>Cancel</button>
          <button class="btn sm solid" type="submit">Use reply</button>
        </div>
      </form>`
    const form = dialog.querySelector('form')
    form.elements.namedItem('prompt').value = prompt
    document.body.append(dialog)
    active = dialog

    return new Promise((resolve, reject) => {
      function finish(error, value) {
        signal?.removeEventListener('abort', cancel)
        dialog.close()
        dialog.remove()
        active = undefined
        if (error) reject(error)
        else resolve(value)
      }
      const cancel = (event) => {
        event?.preventDefault()
        finish({ code: 'cancelled' })
      }
      signal?.addEventListener('abort', cancel, { once: true })
      dialog.addEventListener('cancel', cancel)
      dialog.addEventListener('keydown', (event) => { if (event.key === 'Escape') event.stopPropagation() })
      form.querySelector('[data-cancel]').addEventListener('click', cancel)
      form.querySelector('[data-copy]').addEventListener('click', async () => {
        const status = form.querySelector('[data-copied]')
        try {
          await navigator.clipboard.writeText(prompt)
          status.textContent = 'Prompt copied'
        } catch {
          const input = form.elements.namedItem('prompt')
          input.focus()
          input.select()
          status.textContent = 'Copy the selected prompt.'
        }
      })
      form.addEventListener('submit', (event) => {
        event.preventDefault()
        const text = form.elements.namedItem('reply').value.trim()
        const error = form.querySelector('[data-error]')
        if (!text) return
        if (!json) {
          finish(null, { text })
          return
        }
        try {
          finish(null, JSON.parse(text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')))
        } catch {
          error.textContent = 'Paste the JSON reply from Claude.'
          error.hidden = false
        }
      })
      dialog.showModal()
    })
  }

  return Object.assign(request, { json: (prompt, options) => request(prompt, options, true) })
}

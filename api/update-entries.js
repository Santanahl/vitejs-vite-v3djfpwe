export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { entries } = req.body
  if (!entries || !Array.isArray(entries)) {
    return res.status(400).json({ error: 'Invalid entries data' })
  }

  const token = process.env.GITHUB_TOKEN
  const owner = process.env.GITHUB_OWNER
  const repo  = process.env.GITHUB_REPO
  const path  = 'public/data.json'

  try {
    const getRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/contents/${path}`,
      { headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github.v3+json' } }
    )
    const fileData = await getRes.json()
    const sha = fileData.sha

    const content = Buffer.from(JSON.stringify(entries, null, 2)).toString('base64')

    const updateRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/contents/${path}`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github.v3+json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: 'Update CNC reference entries',
          content,
          sha,
        }),
      }
    )

    if (!updateRes.ok) throw new Error(`GitHub API error: ${updateRes.status}`)
    res.status(200).json({ success: true })
  } catch (err) {
    console.error('GitHub update error:', err)
    res.status(500).json({ error: err.message })
  }
}

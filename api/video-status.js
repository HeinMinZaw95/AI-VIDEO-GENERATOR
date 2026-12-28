export default async function handler(req, res) {
  const allowedOrigins = [
    "https://heinpop.xyz",
    "https://ai-video-generator-heinpop.vercel.app",
    "http://localhost:5500",
    "http://127.0.0.1:5500"
  ];
  const origin = req.headers.origin;
  if (allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });

  const { id } = req.query;
  if (!id) return res.status(400).json({ error: "Missing job id" });

  try {
    const apiRes = await fetch(`https://api.sargalay.com/v1/videos/${encodeURIComponent(id)}`, {
      headers: {
        "Authorization": `Bearer ${process.env.SARGALAY_API_KEY}`
      }
    });

    const data = await apiRes.json();
    if (!apiRes.ok) return res.status(apiRes.status).json(data);

    const status = data.status;
    let streamUrl = null;

    if (status === "completed" || status === "succeeded" || status === "done") {
      streamUrl = `/api/video-content?id=${encodeURIComponent(id)}&index=0`;
    }

    if (status === "failed" || status === "error") {
      // TODO: Refund reserved credits in Firestore if not already refunded
    }

    return res.status(200).json({
      id: data.id || id,
      status,
      streamUrl,
      expires_at: data.expires_at || null,
      usage: data.usage || null
    });
  } catch (err) {
    console.error("video-status error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

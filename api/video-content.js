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

  const { id, index = "0" } = req.query;
  if (!id) return res.status(400).json({ error: "Missing job id" });

  try {
    const targetUrl = `https://api.sargalay.com/v1/videos/${encodeURIComponent(id)}/content?index=${encodeURIComponent(index)}`;

    const upstream = await fetch(targetUrl, {
      headers: {
        "Authorization": `Bearer ${process.env.SARGALAY_API_KEY}`
      }
    });

    if (!upstream.ok) {
      const errText = await upstream.text();
      return res.status(upstream.status).send(errText);
    }

    res.setHeader("Content-Type", upstream.headers.get("content-type") || "video/mp4");
    res.setHeader("Content-Disposition", `attachment; filename="mischief_${id}.mp4"`);

    const arrayBuffer = await upstream.arrayBuffer();
    return res.status(200).send(Buffer.from(arrayBuffer));
  } catch (err) {
    console.error("video-content error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

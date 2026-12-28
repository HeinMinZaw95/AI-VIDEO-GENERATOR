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
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const {
      model = "tbc/mischief-1",
      prompt,
      imageUrl,
      duration = 5,
      aspect_ratio = "16:9",
      userId,
      creditsCost = 1
    } = req.body || {};

    if (!prompt || !imageUrl) {
      return res.status(400).json({ error: "prompt and imageUrl are required" });
    }

    const allowedDurations = [5, 10];
    const allowedRatios = ["16:9", "9:16", "1:1"];
    const safeDuration = allowedDurations.includes(Number(duration)) ? Number(duration) : 5;
    const safeRatio = allowedRatios.includes(aspect_ratio) ? aspect_ratio : "16:9";

    // TODO: Verify Firebase ID token & reserve/deduct `creditsCost` in Firestore transaction

    const payload = {
      model,
      prompt: String(prompt).slice(0, 1200),
      duration: safeDuration,
      aspect_ratio: safeRatio,
      frame_images: [
        {
          type: "image_url",
          frame_type: "first_frame",
          image_url: { url: imageUrl }
        }
      ]
    };

    const apiRes = await fetch("https://api.sargalay.com/v1/videos", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.SARGALAY_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const data = await apiRes.json();
    if (!apiRes.ok) {
      // TODO: Refund reserved credits if API rejected the job
      return res.status(apiRes.status).json(data);
    }

    return res.status(202).json({
      id: data.id,
      status: data.status || "pending",
      polling_url: data.polling_url,
      userId: userId || null,
      creditsCost
    });
  } catch (err) {
    console.error("video-generate error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

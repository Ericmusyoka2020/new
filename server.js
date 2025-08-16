const express = require("express");
const axios = require("axios");
const cors = require("cors");
const { spawn } = require("child_process");

const app = express();
app.use(cors());

// API keys rotation
const API_KEYS = [
    "AIzaSyCKalRjdai_kTTy9EDJXUMcxTZWgTAtJ4Y",
    "AIzaSyCeidOGnq2B7YqYqOcTnyppzdsup8ExYA",
    "AIzaSyA8u1ouSeByriv4gQMaPDqcD-I3qYfkKkU",
    "AIzaSyBWNZ8AH57qIpzLx0-2vLPQJJ3c-Y553og",
    "AIzaSyBuydWvV3vKXAP23b71-Lyu0wj2q7U48oc"
];
let keyIndex = 0;
function getNextKey() {
    const key = API_KEYS[keyIndex];
    keyIndex = (keyIndex + 1) % API_KEYS.length;
    return key;
}

// Search endpoint
app.get("/search", async (req, res) => {
    const query = req.query.q;
    if (!query) return res.status(400).json({ error: "Missing query" });

    try {
        const apiKey = getNextKey();
        const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=20&q=${encodeURIComponent(query)}&key=${apiKey}`;
        const { data } = await axios.get(url);
        res.json(data.items);
    } catch (err) {
        res.status(500).json({ error: "Search failed", details: err.message });
    }
});

// Helper: get direct URL
function getDirectUrl(videoId, type) {
    return new Promise((resolve, reject) => {
        const args = type === "mp4" 
            ? ["-f", "best[ext=mp4]", "-g"] 
            : ["-f", "bestaudio", "-g"];
        args.push(`https://www.youtube.com/watch?v=${videoId}`);

        const proc = spawn("yt-dlp", args);

        let url = "";
        proc.stdout.on("data", (data) => url += data.toString());
        proc.stderr.on("data", () => {});

        proc.on("close", () => {
            if (!url) reject("Failed to get URL");
            else resolve(url.trim());
        });
    });
}

// Download MP4
app.get("/download/mp4", async (req, res) => {
    const videoId = req.query.id;
    if (!videoId) return res.status(400).send("Missing video ID");

    try {
        const url = await getDirectUrl(videoId, "mp4");
        res.redirect(url); // browser downloads directly
    } catch (err) {
        res.status(500).send("Failed to fetch video URL");
    }
});

// Download MP3
app.get("/download/mp3", async (req, res) => {
    const videoId = req.query.id;
    if (!videoId) return res.status(400).send("Missing video ID");

    try {
        const url = await getDirectUrl(videoId, "mp3");
        res.redirect(url); // browser downloads directly
    } catch (err) {
        res.status(500).send("Failed to fetch audio URL");
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`));

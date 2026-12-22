# The Sundered Oath: server edition

A 5e AI Dungeon Master that runs on your computer and plays on your phone over Wi-Fi.
Python rolls every die; four Claude agents run the story. See `CLAUDE.md` for the architecture.

If you want the version that runs entirely on the phone, use `../sundered-oath/`.

## Run it

```bash
cd dnd-swarm
python3 -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                    # then put your key in .env
uvicorn app:app --host 0.0.0.0 --port 8000
```

Find your computer's address, then open `http://THAT-ADDRESS:8000` on a phone on the same Wi-Fi:

- Mac: `ipconfig getifaddr en0`
- Windows: `ipconfig`, then look for "IPv4 Address"
- Linux: `hostname -I`

## Before you share it

There is no login. Anyone who can reach the server can play, and every turn spends your API credit.
That matters most with a Cloudflare quick tunnel: a `trycloudflare.com` link is public, not private.
Only run a tunnel while you are playing, and set a spend limit in the Anthropic Console.

## Models

The original spec named `claude-sonnet-4-5` for the narrator. It was retired from the Claude API on
2026-11-30, so the default is `claude-sonnet-5-6`. Both models can be changed in `.env`.

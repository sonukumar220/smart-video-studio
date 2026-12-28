#!/usr/bin/env python3
# Edge-TTS with word timings: python3 edge-words.py TEXT VOICE OUT.mp3 [RATE] [PITCH]
# Writes OUT.mp3 and OUT.mp3.words.json = [{"t":sec,"d":sec,"w":"शब्द"}, …] (WordBoundary events).
import asyncio, json, sys
import edge_tts

async def main(text, voice, out, rate='+0%', pitch='+0Hz'):
    c = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary='WordBoundary')
    words = []
    with open(out, 'wb') as f:
        async for ch in c.stream():
            if ch['type'] == 'audio':
                f.write(ch['data'])
            elif ch['type'] == 'WordBoundary':
                words.append({'t': ch['offset'] / 1e7, 'd': ch['duration'] / 1e7, 'w': ch['text']})
    with open(out + '.words.json', 'w', encoding='utf8') as f:
        json.dump(words, f, ensure_ascii=False)

if __name__ == '__main__':
    a = sys.argv[1:]
    asyncio.run(main(a[0], a[1], a[2], a[3] if len(a) > 3 and a[3] else '+0%', a[4] if len(a) > 4 and a[4] else '+0Hz'))

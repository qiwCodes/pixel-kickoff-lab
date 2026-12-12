# ⚽ Pixel Kickoff Lab

**Two teams. One ball. Can they learn to score without any example plays?**

![Actual gameplay captured from the browser demo](gameplay.png)

A pixel-art 2v2 football sandbox. Pick a kickoff seed and switch between the initial and trained teams at the same point in the 60-second match. Goals come from the ball crossing a goal line in the simulation; the timer stops the game.

## Run locally · ลองเล่น

    npm start

Open **http://127.0.0.1:4174**. No packages to install. Use the timeline and the **Before training / After self-play** controls. The interface includes both Thai and English.

## What the network sees

Players receive **15 numbers**: their own state, fixed-order relative offsets, ball velocity and a normalized countdown. Coordinates are mirrored for the opposite side. There are no names, rules written in language, scores, or goal coordinates in the input. Players on the same side share a **15 → 8 → 3** policy; different policy checkpoints can face each other. The environment defines which crossings score and when time runs out.

### Training and evaluation

The CPU trainer starts from random weights, mutates/selects a population of 48, and plays policies against other and archived policies over **280 generations**. Training matches last 18 simulated seconds. The largest reward signal is goal differential, with smaller shaping rewards for moving the ball toward the other side, contact and proximity. Only actual goal crossings change the visible score.

The held-out test uses **24 kickoff seeds, each played once per starting side**, and a bank of random opponents not used for training or selection. Each row below has 48 full 60-second matches.

| Focal checkpoint | Wins / Draws / Losses | Actual goals for–against | Focal ball contacts |
| --- | ---: | ---: | ---: |
| Initial vs frozen random bank | 0 / 48 / 0 | 0–0 | 4 |
| Trained vs same frozen random bank | 19 / 24 / 5 | 58–17 | 384 |

Training did not make this policy unbeatable. It lost more than it won against one archived checkpoint (**17 wins, 26 losses**, 5 draws against generation 210). The default replay seed **930** shows an actual **0–0 before / 5–0 after** when both teams’ checkpoints are changed. That match illustrates behavior, not proof that a team gets stronger in every matchup. These results do not establish intentional passing or that the agents understand the rules.

    npm test
    npm run train
    npm run evaluate

[Held-out data](evaluation.json) · [Training data](training.json) · [Engine](engine.mjs)

## ภาษาไทย

นักเตะสองทีมเริ่มจากค่าน้ำหนักสุ่ม ไม่มีตัวอย่างการเล่นจากคน แต่เกมส่งตัวเลขที่จำเป็นให้ และให้รางวัลตามผลในฉาก เวลาในเกมเป็นแค่ตัวเลขนับถอยหลังที่ป้อนให้โมเดล เมื่อหมดเวลา เกมหยุดและส่งผลแพ้–ชนะ เราไม่ได้ให้เน็ตเวิร์กคิดกติกาเอง

ลองเปิด **seed 930** สลับก่อน/หลังฝึกทั้งคู่ เกมแรกจบ 0–0 หลังฝึกมีลูกยิงเข้าจริง แต่ประเมินผลด้วยการสลับข้างและคู่แข่งที่กันไว้ ไม่ได้เลือกเพียงช็อตที่ชนะ

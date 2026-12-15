// Draw on a low-resolution grid so every sprite shares the same pixel size.
const canvas = document.querySelector("canvas"),
  ctx = canvas.getContext("2d");
let seed = 19;
function rand(n) {
  seed = (seed * 16807) % 2147483647;
  return Math.floor((seed * n) / 2147483647);
}
function rect(x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(x, y, w, h);
}
function gradient(y, height, ...colors) {
  const g = ctx.createLinearGradient(0, y, 0, y + height);
  colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
  rect(0, y, 480, height, g);
}
const ink = "#120d2a",
  yellow = "#ffdc75",
  pink = "#ff448f",
  blue = "#53ecff",
  white = "#fff1e6",
  mint = "#58ffc1";
gradient(0, 96, "#130d32", "#382071", "#a04299", "#ff7592");
for (let i = 0; i < 230; i++) {
  const x = rand(480),
    y = rand(70);
  rect(x, y, 1, 1, ["#915acd", "#cf8bce", "#ffd4cb"][rand(3)]);
  if (i % 19 === 0) {
    rect(x - 1, y, 3, 1, white);
    rect(x, y - 1, 1, 3, white);
  }
}
ctx.shadowColor = "#ff9dac";
ctx.shadowBlur = 12;
for (let y = -10; y <= 10; y++) {
  const w = Math.round(Math.sqrt(110 - y * y));
  rect(396 - w, 22 + y, w * 2, 1, white);
}
ctx.shadowBlur = 0;
for (let i = 0; i < 24; i++) {
  const x = rand(480),
    y = rand(36) + 21;
  rect(x, y, rand(28) + 5, 1, "#f089ce55");
  rect(x + 5, y - 2, rand(12) + 3, 2, "#f089ce55");
}
for (let layer = 0; layer < 3; layer++) {
  for (let x = 0; x < 480;) {
    const w = rand(19) + 10,
      y = rand(23) + 34 + layer * 11;
    const c = ["#62328b", "#392063", "#1b1442"][layer];
    rect(x, y, w, 101 - y, c);
    rect(x + 2, y - 3, w - 7, 3, c);
    if (rand(3) === 0) {
      rect(x + 4, y - 11, 1, 10, c);
      rect(x + 4, y - 12, 1, 1, pink);
    }
    for (let i = x + 2; i < x + w - 2; i += 4)
      for (let j = y + 2; j < 93; j += 5) {
        rect(
          i,
          j,
          2,
          2,
          rand(4) === 1 ? [yellow, pink, blue, "#bb7ffc"][rand(4)] : "#79469a",
        );
      }
    x += w + rand(4);
  }
}
rect(0, 91, 480, 33, ink);
rect(0, 91, 480, 2, "#8b5ee6");
rect(0, 94, 480, 1, "#4a3775");
gradient(112, 12, "#402467", "#1e153a");
for (let i = 0; i < 480; i += 19) rect(i, 115, 13, 1, "#68408a");
function sprite(x, y, lines, palette) {
  lines.forEach((line, j) =>
    [...line].forEach((k, i) => {
      if (palette[k]) rect(x + i, y + j, 1, 1, palette[k]);
    }),
  );
}
function worker(x, hair, shirt, styles) {
  const y = 69;
  rect(x - 3, y + 9, 21, 27, ink);
  rect(x - 2, y + 10, 19, 17, "#47345e");
  rect(x + 3, 105, 3, 7, ink);
  rect(x + 10, 105, 3, 7, ink);
  sprite(
    x,
    y,
    [
      "...##########...",
      "..#hhhhhhhhhx#..",
      ".#hhlllhhhhhxx#.",
      ".#hhhhhhhhhhxx#.",
      "#hhhhhhhhhhhhxx#",
      "#hhsshhhsshhxxx#",
      "#hsssssssssshhx#",
      "#hs##ssss##sshh#",
      "#ss##ssss##sssh#",
      "#ss##ssss##sssh#",
      ".#ppssssssppss#.",
      ".#sssssssssss#..",
      "..##sssssss##...",
      "....##sss##.....",
      "..#tttwwwttt#...",
      ".#tttttwttttt#..",
      "#ttttttttttttt#.",
      "#sstttttttttss#.",
      "#ssss#tttt#sss#.",
    ],
    {
      "#": ink,
      h: hair,
      x: "#281a45",
      s: "#ffcb99",
      p: "#ff8b85",
      l: "#b76790",
      w: white,
      t: shirt,
    },
  );
  if (styles === 1) {
    rect(x + 9, y - 4, 6, 5, ink);
    rect(x + 10, y - 3, 4, 4, hair);
    rect(x + 13, y + 7, 3, 7, hair);
  }
  if (styles === 2) {
    rect(x - 2, y + 6, 3, 6, blue);
    rect(x + 14, y + 6, 3, 6, blue);
    rect(x + 1, y, 13, 1, blue);
  }
  if (!styles) {
    rect(x, y + 6, 14, 1, ink);
    rect(x + 1, y + 7, 5, 4, ink);
    rect(x + 8, y + 7, 5, 4, ink);
    rect(x + 2, y + 7, 2, 1, blue);
    rect(x + 9, y + 7, 2, 1, blue);
  }
}
function desk(x, c) {
  rect(x, 96, 64, 5, ink);
  rect(x + 1, 96, 62, 2, "#c57283");
  rect(x + 1, 98, 62, 2, "#753c66");
  for (const a of [x + 3, x + 56]) {
    rect(a, 101, 5, 12, ink);
    rect(a, 101, 2, 11, "#744571");
  }
  rect(x + 7, 79, 23, 14, ink);
  rect(x + 8, 80, 21, 12, "#55517b");
  rect(x + 9, 81, 19, 10, "#29234a");
  rect(x + 16, 85, 4, 2, c);
  rect(x + 16, 93, 5, 3, "#595178");
  rect(x + 13, 95, 11, 1, "#9882bd");
  rect(x + 32, 95, 14, 1, "#c4bbee");
  rect(x + 51, 90, 6, 6, c);
  rect(x + 57, 91, 2, 4, c);
  rect(x + 57, 92, 1, 2, ink);
  rect(x + 51, 90, 6, 1, white);
}
function chat(x, y, c, type) {
  rect(x - 1, y - 1, 24, 18, ink);
  rect(x - 2, y + 1, 26, 14, ink);
  rect(x, y, 22, 16, white);
  rect(x - 1, y + 2, 24, 12, white);
  rect(x + 6, y + 16, 6, 2, white);
  rect(x + 6, y + 18, 3, 2, white);
  if (type === 0)
    for (let i = 0; i < 3; i++) rect(x + 4 + 5 * i, y + 7, 3, 3, c);
  if (type === 1) {
    rect(x + 9, y + 2, 4, 8, c);
    rect(x + 9, y + 11, 4, 3, c);
  }
  if (type === 2)
    sprite(
      x + 4,
      y + 3,
      [
        ".####..####.",
        "############",
        "############",
        "############",
        ".##########.",
        "..########..",
        "...######...",
        "....####....",
        ".....##.....",
      ],
      { "#": pink },
    );
}
worker(278, "#443360", yellow, 0);
desk(248, yellow);
chat(274, 45, "#633fa7", 0);
worker(349, "#77376b", pink, 1);
desk(319, pink);
chat(345, 39, "#fe476d", 1);
worker(420, "#354486", blue, 2);
desk(390, blue);
chat(416, 45, pink, 2);
function plant(x) {
  rect(x + 5, 88, 2, 18, "#16aa88");
  for (let i = 0; i < 3; i++) {
    rect(x - 2, 88 + i * 5, 6, 3, mint);
    rect(x + 1, 90 + i * 5, 5, 3, "#1eba91");
    rect(x + 8, 85 + i * 6, 6, 3, "#39d5b2");
    rect(x + 6, 87 + i * 6, 5, 3, "#149c86");
  }
  rect(x, 103, 12, 3, "#ffad87");
  rect(x + 1, 106, 10, 7, "#c9607f");
}
plant(228);
plant(460);
sprite(
  302,
  100,
  [
    "..y...y........",
    "..yy.yy........",
    "..yyyyy......y.",
    "..ykyky......y.",
    "..ywwwy.....yy.",
    "..yyyyyyyyyyy..",
    "..ywwyyyyyy....",
    "..ywwyyyyyyy...",
    "..ywwyyyyyyy...",
    "..ywwyyyyyyy...",
    "..ywwyyyyyyy...",
    "..ywwyyyyyyy...",
    "..wwww..wwww...",
  ],
  { y: "#ffad50", w: white, k: ink },
);

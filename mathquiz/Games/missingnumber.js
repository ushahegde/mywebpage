const $ = id => document.getElementById(id);
const rand = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const shuffle = a => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

let correct = 0, attempted = 0, streak = 0;

// Each pattern returns five numbers and the rule behind them
const patterns = [
  () => {                       // adding
    const s = rand(2, 101), d = rand(2, 31);
    return { nums: [0,1,2,3,4].map(i => s + i * d), rule: `Add ${d} each time.` };
  },
  () => {                       // multiplying
    const s = rand(2, 11), f = rand(2, 3);
    return { nums: [0,1,2,3,4].map(i => s * f ** i), rule: `Multiply by ${f} each time.` };
  },
  () => {                       // subtracting
    const s = rand(2, 101), d = rand(2, 31);
    return { nums: [4,3,2,1,0].map(i => s + i * d), rule: `Subtract ${d} each time.` };
  },
  () => {                       // dividing
    const s = rand(2, 11), f = rand(2, 3);
    return { nums: [4,3,2,1,0].map(i => s * f ** i), rule: `Divide by ${f} each time.` };
  },
  () => {                       // squares
    const n = rand(5, 14);
    return { nums: [0,1,2,3,4].map(i => (n + i) ** 2),
             rule: `These are the squares of ${n} to ${n + 4}.` };
  },
   
() => {                       // cubes
    const n = rand(1, 6);
    return { nums: [0,1,2,3,4].map(i => (n + i) ** 3), rule: `Cube Numbers - Consecutive cubes, starting from ${n} × ${n} × ${n}.` };
  },
() => {                       // double and add
    const s = rand(2, 8), a = rand(1, 3), t = [s];
    while (t.length < 5) t.push(t.at(-1) * 2 + a);
    return { nums: t, rule: `Double and Add - Double each term, then add ${a}.` };
  },
  () => {                       // sum of two consecutive terms
    const s1 = rand(20,30), s2 = rand(20,30), t = [s1,s2];
    while (t.length < 5) t.push(t.at(-1)  + t.at(-2));
    return { nums: t, rule: `Each term is the sum of previous two terms.` };
  } 
];

// The answer plus three different, nearby, positive numbers
function makeOptions(answer, nums) {
  const gap = Math.abs(nums[1] - nums[0]);
  const near = shuffle([-10, -2, -1, 1, 2, 10, gap, -gap])
    .map(x => answer + x)
    .filter(x => x > 0);
  const wrong = [...new Set(near)].filter(x => x !== answer).slice(0, 3);
  return shuffle([answer, ...wrong]);
}

function newQuestion() {
  const { nums, rule } = patterns[rand(0, patterns.length - 1)]();
  const hidden = rand(0, 4);
  const answer = nums[hidden];

  $("sequence").innerHTML = nums
    .map((n, i) => `<div class="tile${i === hidden ? " missing" : ""}">${i === hidden ? "?" : n}</div>`)
    .join("");

  $("options").innerHTML = "";
  makeOptions(answer, nums).forEach(value => {
    const b = document.createElement("button");
    b.textContent = value;
    b.onclick = () => check(b, value, answer, rule);
    $("options").appendChild(b);
  });

  $("feedback").textContent = "";
  $("next").hidden = true;
}

function check(button, value, answer, rule) {
  const isRight = value === answer;
  attempted++;
  if (isRight) { correct++; streak++; } else { streak = 0; }

  [...$("options").children].forEach(b => {
    b.disabled = true;
    if (Number(b.textContent) === answer) b.classList.add("right");
  });
  if (!isRight) button.classList.add("wrong");

  const tile = document.querySelector(".tile.missing");
  tile.textContent = answer;

  $("feedback").textContent =
    (isRight ? "Correct! " : `Not quite, the answer is ${answer}. `) + rule;
  $("score").textContent = `${correct} `;
  $("streak").textContent = streak;
  $("next").hidden = false;
  $("next").focus();
}

$("next").onclick = newQuestion;
newQuestion();

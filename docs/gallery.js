"use strict";

const byId = id => document.getElementById(id);
const {works, winner, vote, buyer, ballots} = window.exhibition;
const modal = document.querySelector("dialog");
const url = file => "selection/" + file;
const titles = new Map(works.map(w => [w.slug, w.title]));
titles.set("NONE", "Оставить стену пустой");
const states = {PASS:"В финале", REJECT:"Отклонена", EXHAUSTED:"Отбор завершён. Галерист исчерпал лимит просмотров"};
let current = 0;

function node(tag, value, className) {
  const item = document.createElement(tag);
  item.textContent = value;
  if (className) item.className = className;
  return item;
}

function conversation(container, turns) {
  container.replaceChildren();
  for (const turn of turns) {
    const row = node("div", "", "turn");
    const who = node("strong", turn.role);
    if (turn.model) who.append(node("small", turn.model));
    row.append(who, node("p", turn.text));
    container.append(row);
  }
}

function reveal(choice) {
  byId("answer").textContent = choice === undefined ? "" :
    (choice === winner ? "Вы согласны с галеристом." : "Ваш выбор — «" + titles.get(choice) + "».");
  byId("rules").hidden = byId("reveal").hidden = true;
  byId("result").hidden = false;
  byId("winner").textContent = winner === "NONE" ? "Стена свободна" : titles.get(winner);
  conversation(byId("decision"), [vote, ...window.exhibition.explanations, buyer].filter(Boolean));
  if (!vote) byId("decision").textContent = "В финал не прошла ни одна заявка.";
  byId("protocol").hidden = ballots.length === 0;
  conversation(byId("invalid"), ballots);
  for (const button of byId("choices").children) {
    button.disabled = true;
    button.classList.toggle("winner", button.value === winner);
  }
}
function openWork(index) {
  current = index;
  const w = works[index];
  byId("name").textContent = w.title;
  byId("material").textContent = w.material;
  byId("status").textContent = states[w.status] + " · Просмотров готовых картин — " + w.rounds.length;
  modal.querySelector("details").open = false;
  conversation(byId("branch"), w.turns);
  const versions = [{image:w.study, label:"Эскиз", reviews:w.turns.slice(2,4)},
    ...w.rounds.map((r,i) => ({
      image:r.image, label:"Версия " + (i+1), previous:i ? w.rounds[i-1].image : w.study,
      reviews:r.reviews, prompt:r.prompt, talks:r.talks,
      reason:i ? w.rounds[i-1].decision : w.turns[3].text
    }))];
  const buttons = byId("versions");
  buttons.replaceChildren();
  for (const version of versions) {
    const button = node("button", version.label);
    button.onclick = () => {
      byId("image").src = byId("full").href = url(version.image);
      byId("image").alt = w.title + " · " + version.label;
      byId("before").hidden = !version.previous;
      byId("pair").classList.toggle("two", Boolean(version.previous));
      if (version.previous) {
        byId("old").src = byId("oldFull").href = url(version.previous);
        byId("old").alt = w.title + " · до";
        byId("oldName").textContent = version === versions[1] ? "Эскиз" : "До";
      }
      byId("newName").textContent = version.label;
      const transcript = [];
      if (version.reason) transcript.push({role:"Предыдущий просмотр", text:version.reason});
      if (version.talks?.length) {
        transcript.push(...version.talks.slice(0,-1));
        transcript.push({role:"Промпт художника", text:version.prompt});
      } else if (version.prompt) {
        transcript.push({role:"Промпт без правок", text:version.prompt});
      }
      transcript.push(...version.reviews.map((t,i) => i < version.reviews.length - 1
        ? {...t,role:"Ответ вне протокола"} : t));
      conversation(byId("review"), transcript);
      for (const b of buttons.children) b.setAttribute("aria-pressed", String(b === button));
    };
    buttons.append(button);
  }
  buttons.lastElementChild.click();
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  byId("close").focus({preventScroll:true});
}
for (const [index,w] of works.entries()) {
  const button = node("button", "", "picture");
  const img = new Image();
  img.src = url(w.rounds.at(-1)?.image ?? w.study);
  img.alt = "";
  const frame = node("span", "", "frame");
  frame.append(img);
  button.append(frame, node("span", w.title), node("span", "Открыть", "action"));
  button.onclick = () => openWork(index);
  byId("pictures").append(button);
}
for (const [slug,title] of titles) {
  const button = node("button",title);
  button.value = slug;
  button.onclick = () => reveal(slug);
  byId("choices").append(button);
}
byId("reveal").onclick = () => reveal();
byId("close").onclick = () => modal.close();
byId("next").onclick = () => openWork((current + 1) % works.length);
modal.addEventListener("click", event => {
  if (event.target !== modal) return;
  const rect = modal.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) modal.close();
});

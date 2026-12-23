(() => {
  const q = id => document.getElementById(id);
  const data = JSON.parse(q('spread-data').textContent);
  const select = q('spread-lang'), pause = q('spread-pause'), listen = q('spread-listen');
  const text = q('spread-text'), audio = new Audio();
  audio.preload = 'none';
  let index = 0, word = 0, timer = null, audioMode = false, running = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  function stopAudio() { audioMode = false; audio.pause(); audio.removeAttribute('src'); }
  function highlight(i) {
    text.querySelectorAll('span').forEach((s, n) => s.classList.toggle('lit', n === i));
  }
  function updatePause() { pause.textContent = running ? pause.dataset.pause : pause.dataset.resume; }
  function tick() {
    clearInterval(timer);
    if (!running) return;
    timer = setInterval(() => {
      const spans = text.querySelectorAll('span');
      if (audioMode) return;
      highlight(word++ % spans.length);
    }, 410);
  }
  function draw() {
    stopAudio();
    const lang = select.value, book = data[lang], page = book.pages[index];
    q('spread-image').src = page.image;
    document.querySelector('.demo-link').href = 'https://meowglibooks.com/' + lang + '/'; // читать дальше — на языке, выбранном в демо
    q('spread-title').textContent = book.title;
    q('spread-heading').textContent = page.heading;
    text.lang = lang === 'pt' ? 'pt-BR' : lang;
    text.replaceChildren();
    // Preserve every punctuation glyph, but do not count dashes as words.
    // A joined em dash (hooves—you) must still have two timed spans.
    let offset = 0;
    for (const match of page.text.matchAll(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:[-'’][\p{L}\p{N}][\p{L}\p{M}\p{N}]*)*/gu)) {
      text.append(document.createTextNode(page.text.slice(offset, match.index)));
      const span = document.createElement('span');
      span.textContent = match[0];
      text.append(span);
      offset = match.index + match[0].length;
    }
    text.append(document.createTextNode(page.text.slice(offset)));
    listen.hidden = !page.audio;
    q('spread-count').textContent = (index + 1) + ' / ' + book.pages.length;
    word = 0; highlight(0); tick(); updatePause();
  }
  function move(n) {
    index = (index + n + data[select.value].pages.length) % data[select.value].pages.length;
    draw();
  }
  q('spread-prev').addEventListener('click', () => move(-1));
  q('spread-next').addEventListener('click', () => move(1));
  select.addEventListener('change', draw);
  pause.addEventListener('click', () => {
    running = !running;
    if (!running) audio.pause();
    else if (audioMode) audio.play().catch(stopAudio);
    tick(); updatePause();
  });
  listen.addEventListener('click', async () => {
    const page = data[select.value].pages[index];
    if (!page.audio) return;
    audio.src = page.audio; audioMode = true;
    running = true; updatePause(); tick();
    try { await audio.play(); } catch { stopAudio(); }
  });
  audio.addEventListener('timeupdate', () => {
    const words = data[select.value].pages[index].words || [];
    const at = words.findIndex(w => audio.currentTime >= w[1] && audio.currentTime <= w[2]);
    if (at >= 0) highlight(at);
  });
  audio.addEventListener('ended', () => { audioMode = false; running = false; tick(); updatePause(); });
  draw();
})();

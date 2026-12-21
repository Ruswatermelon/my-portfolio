(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fmt = t => {
    if (!isFinite(t)) return '0:00';
    return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  };

  /* ---------- Модальные окна ---------- */
  $$('[data-open]').forEach(b => b.addEventListener('click', () => $('#modal-' + b.dataset.open).showModal()));
  $$('[data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
  $$('dialog.modal').forEach(d => {
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
    d.addEventListener('close', () => $$('audio, video', d).forEach(m => m.pause()));
  });

  /* ---------- 2. Видеоплеер ---------- */
  (() => {
    const wrap = $('#vidWrap'), v = $('#vid'), play = $('#vidPlay'), big = $('#vidBig'),
      seek = $('#vidSeek'), time = $('#vidTime'), mute = $('#vidMute'), vol = $('#vidVol'),
      speed = $('#vidSpeed'), fs = $('#vidFs'), msg = $('#vidMsg');
    const toggle = () => (v.paused ? v.play() : v.pause());
    const upd = () => {
      seek.value = v.duration ? (v.currentTime / v.duration) * 1000 : 0;
      time.textContent = fmt(v.currentTime) + ' / ' + fmt(v.duration);
    };
    [play, big, v].forEach(el => el.addEventListener('click', toggle));
    v.addEventListener('play', () => { wrap.classList.add('is-playing'); play.textContent = '⏸'; });
    v.addEventListener('pause', () => { wrap.classList.remove('is-playing'); play.textContent = '▶'; });
    v.addEventListener('timeupdate', upd);
    v.addEventListener('loadedmetadata', () => { msg.hidden = true; upd(); });
    v.addEventListener('error', () => { if (v.getAttribute('src')) msg.hidden = false; });
    seek.addEventListener('input', () => { if (v.duration) v.currentTime = (seek.value / 1000) * v.duration; });
    vol.addEventListener('input', () => { v.volume = vol.value; v.muted = false; });
    v.addEventListener('volumechange', () => { mute.textContent = v.muted || v.volume === 0 ? '🔇' : '🔊'; });
    mute.addEventListener('click', () => { v.muted = !v.muted; });
    speed.addEventListener('change', () => { v.playbackRate = +speed.value; });
    fs.addEventListener('click', () => (document.fullscreenElement ? document.exitFullscreen() : wrap.requestFullscreen?.()));
    wrap.addEventListener('keydown', e => {
      if (e.target !== wrap) return;
      if (e.code === 'Space' || e.key === 'k') { e.preventDefault(); toggle(); }
      if (e.key === 'ArrowRight') v.currentTime += 5;
      if (e.key === 'ArrowLeft') v.currentTime -= 5;
      if (e.key === 'f') fs.click();
    });
  })();

  /* ---------- 3. Галерея 3D ---------- */
  (() => {
    const slides = ['Общий вид', 'Спереди', 'Сбоку', 'Сзади', 'Крупный план', 'Каркас (wireframe)']
      .map((label, i) => ({ label, hue: 235 + i * 28, src: `images/model${i + 1}.jpg` }));
    const stage = $('#galStage'), thumbs = $('#galThumbs'), count = $('#galCount');
    let cur = 0;
    const cube = '<svg viewBox="0 0 100 100" fill="none" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"><path d="M50 8 88 28v44L50 92 12 72V28z" fill="rgba(255,255,255,.12)"/><path d="M12 28 50 48l38-20M50 48v44"/></svg>';
    const render = () => {
      const s = slides[cur];
      stage.innerHTML = s.src
        ? ''
        : `<div class="gal__ph" style="--h:${s.hue}">${cube}<b>${s.label}</b><small>Здесь будет рендер модели</small></div>`;
      if (s.src) { const img = new Image(); img.src = s.src; img.alt = s.label; stage.append(img); }
      count.textContent = `${cur + 1} / ${slides.length}`;
      thumbs.innerHTML = '';
      slides.forEach((sl, i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'gal__thumb'; b.setAttribute('aria-label', sl.label);
        b.style.setProperty('--h', sl.hue);
        if (i === cur) b.setAttribute('aria-current', 'true');
        b.innerHTML = sl.src ? `<img src="${sl.src}" alt="">` : '<span></span>';
        b.addEventListener('click', () => { cur = i; render(); });
        thumbs.append(b);
      });
      $('[aria-current]', thumbs)?.scrollIntoView({ block: 'nearest', inline: 'center' });
    };
    const go = d => { cur = (cur + d + slides.length) % slides.length; render(); };
    $('#galPrev').addEventListener('click', () => go(-1));
    $('#galNext').addEventListener('click', () => go(1));
    $('#modal-gallery').addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
    });
    render();
  })();

  /* ---------- 4. Код ---------- */
  (() => {
    const files = {
      'main.cpp': { lang: 'cpp', code:
`#include <iostream>
#include <vector>
#include <string>

// Простая структура: проект в портфолио
struct Project {
    std::string title;
    int year;
};

int main() {
    std::vector<Project> projects = {
        {"Quest Campus", 2024},
        {"Видеоплеер", 2025},
        {"Музыкальный плеер", 2026}
    };

    for (const auto& p : projects) {
        std::cout << p.title << " (" << p.year << ")" << std::endl;
    }

    return 0;
}` },
    };
    const rules = {
      cpp: [['\\/\\/.*|\\/\\*[\\s\\S]*?\\*\\/', 't-c'], ['#\\w+(?:\\s*<[^>]+>)?', 't-t'], ['"(?:\\\\.|[^"\\\\])*"', 't-s'],
        ['\\b(?:int|double|float|char|bool|void|auto|const|return|for|while|if|else|struct|class|public|private|using|namespace|new|delete|true|false|nullptr|template|typename|static)\\b', 't-k'],
        ['\\bstd\\b|\\b(?:string|vector|cout|cin|endl)\\b', 't-p'], ['\\b\\d+(?:\\.\\d+)?\\b', 't-n'], ['\\b[A-Za-z_]\\w*(?=\\()', 't-f']],
      js: [['\\/\\/.*|\\/\\*[\\s\\S]*?\\*\\/', 't-c'], ['"(?:\\\\.|[^"\\\\])*"|\'(?:\\\\.|[^\'\\\\])*\'', 't-s'],
        ['\\b(?:const|let|var|function|return|new|if|else|for|of|in|true|false|null|catch|async|await)\\b', 't-k'],
        ['\\b\\d+(?:\\.\\d+)?\\b', 't-n'], ['\\b[A-Za-z_$][\\w$]*(?=\\()', 't-f']],
      css: [['\\/\\*[\\s\\S]*?\\*\\/', 't-c'], ['#[0-9a-fA-F]{3,8}\\b|\\b\\d*\\.?\\d+(?:px|rem|em|vh|vw|%|s)?\\b', 't-n'],
        ['@[\\w-]+', 't-k'], ['[.#][\\w-]+|:{1,2}[\\w-]+(?=[\\s,{:])', 't-t'], ['[\\w-]+(?=\\s*:)', 't-p'], ['var\\(--[\\w-]+\\)', 't-f']],
      html: [['<!--[\\s\\S]*?-->', 't-c'], ['"[^"]*"', 't-s'], ['<\\/?[\\w-]+|\\/?>', 't-t'], ['[\\w-]+(?==)', 't-a']],
    };
    const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const highlight = (code, lang) => {
      const r = rules[lang];
      const re = new RegExp(r.map(x => '(' + x[0] + ')').join('|'), 'g');
      let out = '', last = 0, m;
      while ((m = re.exec(code))) {
        out += esc(code.slice(last, m.index));
        const k = m.findIndex((x, i) => i && x !== undefined) - 1;
        out += `<span class="${r[k][1]}">${esc(m[0])}</span>`;
        last = re.lastIndex;
        if (m[0] === '') re.lastIndex++;
      }
      return out + esc(code.slice(last));
    };
    const tabs = $('#codeTabs'), src = $('#codeSrc'), lines = $('#codeLines'), copy = $('#codeCopy');
    let active = 'main.cpp';
    const show = name => {
      active = name;
      const f = files[name];
      src.innerHTML = highlight(f.code, f.lang);
      lines.textContent = f.code.split('\n').map((_, i) => i + 1).join('\n');
      $$('button', tabs).forEach(b => b.setAttribute('aria-selected', b.textContent === name));
    };
    Object.keys(files).forEach(name => {
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'tab'); b.textContent = name;
      b.addEventListener('click', () => show(name));
      tabs.append(b);
    });
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(files[active].code); copy.textContent = 'Скопировано'; }
      catch { copy.textContent = 'Не удалось'; }
      setTimeout(() => (copy.textContent = 'Копировать'), 1600);
    });
    show(active);
  })();

  /* ---------- 5. Музыкальный плеер ---------- */
  (() => {
    const root = $('.mp'), a = $('#mpAudio'), list = $('#mpList');
    const tracks = [
      { title: 'Трек 1', artist: 'Руслан К', src: 'music/track1.mp3' },
      { title: 'Трек 2', artist: 'Руслан К', src: 'music/track2.mp3' },
      { title: 'Трек 3', artist: 'Руслан К', src: 'music/track3.mp3' },
    ];
    let cur = 0, repeat = false;
    const status = $('#mpStatus'), playBtn = $('#mpPlay'), seek = $('#mpSeek');
    const renderList = () => {
      list.innerHTML = '';
      tracks.forEach((t, i) => {
        const li = document.createElement('li');
        const b = document.createElement('button');
        b.type = 'button';
        if (i === cur) b.setAttribute('aria-current', 'true');
        b.innerHTML = `<span>${t.title}</span><small>${t.artist}</small>`;
        b.addEventListener('click', () => load(i, true));
        li.append(b); list.append(li);
      });
    };
    function load(i, autoplay) {
      cur = (i + tracks.length) % tracks.length;
      const t = tracks[cur];
      a.src = t.src; status.textContent = '';
      $('#mpTitle').textContent = t.title; $('#mpArtist').textContent = t.artist;
      renderList();
      if (autoplay) a.play().catch(() => {});
    }
    a.addEventListener('play', () => { root.classList.add('is-playing'); playBtn.textContent = '⏸'; });
    a.addEventListener('pause', () => { root.classList.remove('is-playing'); playBtn.textContent = '▶'; });
    a.addEventListener('timeupdate', () => {
      seek.value = a.duration ? (a.currentTime / a.duration) * 1000 : 0;
      $('#mpCur').textContent = fmt(a.currentTime);
    });
    a.addEventListener('loadedmetadata', () => { $('#mpDur').textContent = fmt(a.duration); status.textContent = ''; });
    a.addEventListener('error', () => { status.textContent = 'Трек пока не добавлен'; });
    a.addEventListener('ended', () => (repeat ? (a.currentTime = 0, a.play()) : load(cur + 1, true)));
    seek.addEventListener('input', () => { if (a.duration) a.currentTime = (seek.value / 1000) * a.duration; });
    $('#mpVol').addEventListener('input', e => { a.volume = e.target.value; });
    playBtn.addEventListener('click', () => (a.paused ? a.play().catch(() => {}) : a.pause()));
    $('#mpPrev').addEventListener('click', () => (a.currentTime > 3 ? (a.currentTime = 0) : load(cur - 1, !a.paused)));
    $('#mpNext').addEventListener('click', () => load(cur + 1, !a.paused));
    $('#mpRepeat').addEventListener('click', e => { repeat = !repeat; e.currentTarget.setAttribute('aria-pressed', repeat); });
    a.volume = 0.8;
    load(0, false);
  })();
  /* ---------- 6. Форма обратной связи ---------- */
  (() => {
    const form = $('#fbForm');
    if (!form) return;
    const username = $('#fbName'), email = $('#fbEmail'), topic = $('#fbTopic'),
      message = $('#fbMessage'), agreement = $('#fbAgree'), result = $('#fbResult'),
      charCount = $('#fbCount'), counterText = $('.fb__counter', form);
    const TO = 'ruslan228vzxh@gmail.com';

    const showError = (input, errorId, text) => {
      input.classList.add('invalid');
      input.classList.remove('valid');
      input.setAttribute('aria-invalid', 'true');
      $('#' + errorId).textContent = text;
    };
    const clearError = (input, errorId) => {
      input.classList.remove('invalid');
      input.classList.add('valid');
      input.setAttribute('aria-invalid', 'false');
      $('#' + errorId).textContent = '';
    };

    const validateName = () => {
      if (username.value.trim().length < 2) { showError(username, 'fbNameError', 'Введите имя (минимум 2 символа)'); return false; }
      clearError(username, 'fbNameError'); return true;
    };
    const validateEmail = () => {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) { showError(email, 'fbEmailError', 'Введите корректный email'); return false; }
      clearError(email, 'fbEmailError'); return true;
    };
    const validateTopic = () => {
      if (topic.value === '') { showError(topic, 'fbTopicError', 'Выберите тему обращения'); return false; }
      clearError(topic, 'fbTopicError'); return true;
    };
    const validateMessage = () => {
      const len = message.value.trim().length;
      if (len < 20) { showError(message, 'fbMessageError', 'Сообщение должно содержать минимум 20 символов'); return false; }
      if (len > 500) { showError(message, 'fbMessageError', 'Сообщение не должно превышать 500 символов'); return false; }
      clearError(message, 'fbMessageError'); return true;
    };
    const validateAgreement = () => {
      const err = $('#fbAgreeError');
      if (!agreement.checked) { err.textContent = 'Необходимо согласие на обработку данных'; return false; }
      err.textContent = ''; return true;
    };

    // Счётчик символов
    message.addEventListener('input', () => {
      const count = message.value.length;
      charCount.textContent = count;
      counterText.classList.toggle('warning', count > 450);
    });

    // Мгновенная проверка
    username.addEventListener('input', validateName);
    email.addEventListener('input', validateEmail);
    message.addEventListener('input', validateMessage);
    topic.addEventListener('change', validateTopic);
    agreement.addEventListener('change', validateAgreement);

    // Карточка успешной отправки
    const showSuccess = () => {
      const nameValue = username.value.trim();
      const emailValue = email.value.trim();
      const topicText = topic.options[topic.selectedIndex].text;
      const messageValue = message.value.trim();

      result.innerHTML = '';
      const card = document.createElement('div');
      card.className = 'fb__success';

      const p = text => { const el = document.createElement('p'); el.textContent = text; return el; };
      const title = document.createElement('p');
      title.innerHTML = '<strong>Обращение успешно подготовлено!</strong>';

      // Ссылка, чтобы письмо реально ушло через почтовый клиент
      const body = `Имя: ${nameValue}\nEmail: ${emailValue}\n\n${messageValue}`;
      const mail = document.createElement('a');
      mail.className = 'btn btn--small btn--light';
      mail.href = `mailto:${TO}?subject=${encodeURIComponent('Проект: ' + topicText)}&body=${encodeURIComponent(body)}`;
      mail.textContent = 'Отправить письмом';

      card.append(title,
        p(`Спасибо, ${nameValue}! Ваша обратная связь очень важна для меня.`),
        p(`Тема: ${topicText}`), p(`Email: ${emailValue}`), p(`Сообщение: ${messageValue}`), mail);
      result.append(card);

      // Очистка формы и сброс состояний
      form.reset();
      [username, email, topic, message].forEach(f => {
        f.classList.remove('valid', 'invalid');
        f.removeAttribute('aria-invalid');
      });
      charCount.textContent = '0';
      counterText.classList.remove('warning');
    };

    form.addEventListener('submit', e => {
      e.preventDefault();
      const checks = [validateName(), validateEmail(), validateTopic(), validateMessage(), validateAgreement()];
      if (checks.every(Boolean)) showSuccess();
      else $('.invalid, [aria-invalid="true"]', form)?.focus();
    });
  })();
})();
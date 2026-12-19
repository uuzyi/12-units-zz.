// ── 小視窗裡面的網頁 ─────────────────────────
// 每個示範用一個 iframe 當小視窗。iframe 的寬度就是小視窗的視窗寬度，
// 所以 vw、rem、% 都是瀏覽器自己算的，不是程式假裝的。
const frameBodies = {
  px: '<p class="text">這行字是 1rem</p><div class="box px" data-measure="px">150px</div>',
  rem: '<div class="box rem" data-measure="rem">8rem</div><div class="box px" data-measure="px">150px</div>',
  pv: '<div class="parent" data-measure="parent"><div class="box percent" data-measure="percent">50%</div></div><div class="box vw" data-measure="vw">50vw</div>'
};

const frameStyle =
  'html{font-size:16px}' +
  'body{margin:0;padding:10px;font-family:system-ui,sans-serif;font-size:16px;color:#1f2937}' +
  '.text{font-size:1rem;margin:0 0 8px;white-space:nowrap}' +
  '.box{height:44px;margin-bottom:10px;border-radius:8px;color:#fff;font-size:16px;font-weight:700;display:flex;align-items:center;padding-left:8px;white-space:nowrap;box-sizing:border-box}' +
  '.px{width:150px;background:#1e3a8a}' +
  '.rem{width:8rem;background:#c2410c}' +
  '.parent{width:200px;max-width:100%;outline:2px dashed #64748b;outline-offset:3px;padding:8px 0;margin:4px 0 16px}' +
  '.percent{width:50%;background:#0f766e;margin:0}' +
  '.vw{width:50vw;background:#6d28d9}';

const frameScript =
  'function report(){' +
  '  const sizes={};' +
  '  const items=document.querySelectorAll("[data-measure]");' +
  '  for(let i=0;i<items.length;i++){sizes[items[i].dataset.measure]=Math.round(items[i].getBoundingClientRect().width);}' +
  '  sizes.viewport=document.documentElement.clientWidth;' +
  '  sizes.root=parseFloat(getComputedStyle(document.documentElement).fontSize);' +
  '  parent.postMessage({demo:DEMO,sizes:sizes},"*");' +
  '}' +
  'window.addEventListener("message",function(event){' +
  '  if(event.source!==parent){return;}' +
  '  const data=event.data;' +
  '  if(data.root){document.documentElement.style.fontSize=data.root+"px";}' +
  '  const box=document.querySelector(".parent");' +
  '  if(box&&data.parent){box.style.width=data.parent+"px";}' +
  '  requestAnimationFrame(report);' +
  '});' +
  'window.addEventListener("resize",function(){requestAnimationFrame(report);});' +
  'report();';

function buildFrame(demoName) {
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><style>' + frameStyle + '</style></head><body>' +
    frameBodies[demoName] +
    '<script>const DEMO="' + demoName + '";' + frameScript + '<\/script></body></html>';
}

// ── 每個示範的說明句子 ─────────────────────────
const sayText = {
  px: function (s) {
    return '小視窗 <b>' + s.viewport + 'px</b> 寬、根元素字級 <b>' + s.root + 'px</b>。上面那行 1rem 的字現在是 <b>' + s.root + 'px</b>，但 px 方塊還是 <b>' + s.px + 'px</b>，一點都沒變。';
  },
  rem: function (s) {
    return '<b>8rem</b> = 8 × ' + s.root + 'px = <b>' + s.rem + 'px</b>。旁邊的 150px 方塊還是 <b>' + s.px + 'px</b>。';
  },
  pv: function (s) {
    return '<b>50%</b> = 外層容器 ' + s.parent + 'px 的一半 = <b>' + s.percent + 'px</b>。<b>50vw</b> = 小視窗 ' + s.viewport + 'px 的一半 = <b>' + s.vw + 'px</b>。';
  }
};

const startValues = { viewport: 320, root: 16, parent: 200 };
const demos = {};

function sendToFrame(demo) {
  demo.frame.style.width = demo.values.viewport + 'px';
  demo.frame.contentWindow.postMessage({ root: demo.values.root, parent: demo.values.parent }, '*');
}

function updateCode(demo, key, flash) {
  const spots = demo.element.querySelectorAll('[data-code="' + key + '"]');
  for (let i = 0; i < spots.length; i++) {
    spots[i].textContent = demo.values[key];
    if (flash) {
      spots[i].classList.add('flash');
      setTimeout(function () { spots[i].classList.remove('flash'); }, 400);
    }
  }
}

// 小視窗最寬只能到舞台的寬度，手機上才不會超出畫面
function fitViewportSlider(demo) {
  const control = demo.element.querySelector('[data-key="viewport"]');
  if (!control) { return; }
  const input = control.querySelector('input');
  const room = demo.stage.clientWidth - 20 - 4;
  const step = Number(control.dataset.step);
  const most = Math.max(200, Math.min(600, Math.floor(room / step) * step));
  input.max = most;
  if (demo.values.viewport > most) {
    setValue(demo, 'viewport', most, false);
  }
}

// 外層容器最寬只到小視窗裡能放的寬度（左右各留 10px）
function fitParentSlider(demo) {
  const control = demo.element.querySelector('[data-key="parent"]');
  if (!control) { return; }
  const input = control.querySelector('input');
  const step = Number(control.dataset.step);
  const most = Math.floor((demo.values.viewport - 20) / step) * step;
  input.max = most;
  if (demo.values.parent > most) {
    setValue(demo, 'parent', most, false);
  }
}

function setValue(demo, key, value, flash) {
  demo.values[key] = value;
  const control = demo.element.querySelector('[data-key="' + key + '"]');
  control.querySelector('input').value = value;
  control.querySelector('.now').textContent = value + 'px';
  updateCode(demo, key, flash);
  if (key === 'viewport') { fitParentSlider(demo); }
  sendToFrame(demo);
}

function setupDemo(element) {
  const name = element.dataset.demo;
  const demo = {
    name: name,
    element: element,
    frame: element.querySelector('iframe'),
    stage: element.querySelector('.stage'),
    say: element.querySelector('.say'),
    values: { viewport: startValues.viewport, root: startValues.root, parent: startValues.parent }
  };
  demos[name] = demo;

  const controls = element.querySelectorAll('.control');
  for (let i = 0; i < controls.length; i++) {
    const control = controls[i];
    const key = control.dataset.key;
    const input = control.querySelector('input');
    const step = Number(control.dataset.step);
    input.min = control.dataset.min;
    input.max = control.dataset.max;
    input.step = step;
    input.value = demo.values[key];
    control.querySelector('.now').textContent = demo.values[key] + 'px';

    input.addEventListener('input', function () {
      setValue(demo, key, Number(input.value), true);
    });

    const stepButtons = control.querySelectorAll('.step');
    for (let j = 0; j < stepButtons.length; j++) {
      stepButtons[j].addEventListener('click', function () {
        const next = demo.values[key] + step * Number(stepButtons[j].dataset.dir);
        const low = Number(input.min);
        const high = Number(input.max);
        if (next >= low && next <= high) {
          setValue(demo, key, next, true);
        }
      });
    }
  }

  element.querySelector('.reset').addEventListener('click', function () {
    for (let i = 0; i < controls.length; i++) {
      const key = controls[i].dataset.key;
      setValue(demo, key, startValues[key], true);
    }
    fitViewportSlider(demo);
  });

  demo.frame.addEventListener('load', function () {
    fitViewportSlider(demo);
    sendToFrame(demo);
  });
  demo.frame.srcdoc = buildFrame(name);
}

// 小視窗量好尺寸後，回傳給外面，用來寫說明句子
window.addEventListener('message', function (event) {
  const data = event.data;
  if (!data || !data.demo || !demos[data.demo]) { return; }
  const demo = demos[data.demo];
  if (event.source !== demo.frame.contentWindow) { return; }
  demo.say.innerHTML = sayText[data.demo](data.sizes);
});

const demoElements = document.querySelectorAll('.demo');
for (let i = 0; i < demoElements.length; i++) {
  setupDemo(demoElements[i]);
}

window.addEventListener('resize', function () {
  for (const name in demos) {
    fitViewportSlider(demos[name]);
    sendToFrame(demos[name]);
  }
});

// ── 問答 ─────────────────────────────
const questions = [
  {
    q: '示範一裡，把根元素字級從 16px 調到 24px，寫 width: 150px 的方塊會變多寬？',
    a: ['還是 150px', '變成 225px', '變成跟小視窗一樣寬'],
    right: 0,
    why: 'px 是固定的長度，不看字級也不看視窗，所以還是 150px。'
  },
  {
    q: '示範二裡，根元素字級是 20px，寫 width: 8rem 的方塊是幾 px？',
    a: ['128px', '160px', '8px'],
    right: 1,
    why: '1rem 等於根元素的字級，所以 8rem = 8 × 20px = 160px。'
  },
  {
    q: '示範三裡，小視窗寬度不動，只把外層容器調窄。哪一個方塊會跟著變窄？',
    a: ['50% 的綠色方塊', '50vw 的紫色方塊', '兩個都會變窄'],
    right: 0,
    why: '寬度的 % 跟著外層容器（父元素）的寬度；vw 只跟著視窗寬度，視窗沒變，50vw 就不變。'
  }
];

const quizList = document.querySelector('#quiz-list');
for (let i = 0; i < questions.length; i++) {
  const item = questions[i];
  const box = document.createElement('article');
  const title = document.createElement('h3');
  const row = document.createElement('div');
  const feedback = document.createElement('p');
  box.className = 'q';
  row.className = 'choices';
  feedback.className = 'feedback';
  feedback.setAttribute('aria-live', 'polite');
  title.textContent = (i + 1) + '　' + item.q;

  for (let j = 0; j < item.a.length; j++) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = item.a[j];
    button.addEventListener('click', function () {
      const all = row.querySelectorAll('button');
      for (let k = 0; k < all.length; k++) {
        all[k].classList.remove('right', 'wrong');
      }
      if (j === item.right) {
        button.classList.add('right');
        feedback.className = 'feedback ok';
        feedback.textContent = '答對了！' + item.why;
      } else {
        button.classList.add('wrong');
        feedback.className = 'feedback no';
        feedback.textContent = '不是這個，回去示範再拉拉看，然後再選一次。';
      }
    });
    row.append(button);
  }
  box.append(title, row, feedback);
  quizList.append(box);
}

// ── 導覽列：手機版漢堡選單 ─────────────────
const menuButton = document.querySelector('.menu-btn');
const pageMenu = document.querySelector('#page-menu');
function setMenu(open) {
  pageMenu.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', open);
  menuButton.textContent = open ? '✕' : '☰';
  menuButton.setAttribute('aria-label', open ? '關閉選單' : '打開選單');
}
menuButton.addEventListener('click', function () {
  setMenu(!pageMenu.classList.contains('open'));
});

// ── 導覽列：標出目前看到哪一段 ─────────────
const menuLinks = pageMenu.querySelectorAll('a');
for (let i = 0; i < menuLinks.length; i++) {
  menuLinks[i].addEventListener('click', function () { setMenu(false); });
}
function markCurrentSection() {
  let current = 0;
  for (let i = 0; i < menuLinks.length; i++) {
    const section = document.querySelector(menuLinks[i].getAttribute('href'));
    if (section.getBoundingClientRect().top <= 120) { current = i; }
  }
  // 捲到最底時，最後一段可能碰不到上方，直接標最後一個
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
    current = menuLinks.length - 1;
  }
  for (let i = 0; i < menuLinks.length; i++) {
    menuLinks[i].classList.toggle('now', i === current);
    if (i === current) {
      menuLinks[i].setAttribute('aria-current', 'true');
    } else {
      menuLinks[i].removeAttribute('aria-current');
    }
  }
}
window.addEventListener('scroll', markCurrentSection);
markCurrentSection();

/** 여는 동안의 첫 화면: 진행 정도, 실패했을 때의 안내. 무엇이 실패했는지에 따라 할 수 있는 일을 알려 준다. */
export class LoadError extends Error {}
export class GraphicsError extends Error {}

const $ = (id: string) => document.getElementById(id)!;
const start = $('start'),
  go = $('go') as HTMLButtonElement,
  note = $('note');
/** 마우스가 없는 기기에서는 걸을 수 없다 */
export const touchOnly = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
document.body.classList.toggle('touch', touchOnly);

let shown = 0,
  work = 0,
  net = 0;
function show() {
  shown = Math.max(shown, Math.min(1, work * 0.6 + net * 0.4));
  const p = Math.round(shown * 100);
  go.style.setProperty('--p', `${p}%`);
  go.textContent = `불러오는 중 ${p}%`;
}
/** 받은 정도 0~1 */
export function downloaded(v: number) {
  net = Math.max(net, v);
  if (start.dataset.state === 'loading') show();
}
/** 장면을 만든 정도 0~1을 적고, 긴 계산 사이에 화면을 한 번 그리게 둔다. 가려진 탭에서는 그리기를 기다리지 않는다 */
export async function breathe(v: number) {
  work = v;
  show();
  await new Promise<void>((ok) => {
    const t = setTimeout(ok, 60);
    requestAnimationFrame(() => {
      clearTimeout(t);
      setTimeout(ok);
    });
  });
}
/** 다 열렸다. wait이면 시작 단추를 누를 때까지 안내를 남긴다 */
export function opened(wait: boolean) {
  start.dataset.state = 'ready';
  document.body.classList.add('open');
  if (!wait) {
    start.hidden = true;
    return;
  }
  go.disabled = false;
  go.textContent = touchOnly ? '풍경 보기' : '걷기 시작';
}
export function failed(e: unknown) {
  console.error(e);
  start.hidden = false;
  start.dataset.state = 'error';
  document.body.classList.remove('open');
  if (e instanceof GraphicsError)
    note.textContent =
      '이 브라우저에서 3D 그래픽(WebGL2)을 쓸 수 없습니다. 브라우저를 최신 버전으로 올리거나, 설정에서 하드웨어 가속을 켠 뒤 다시 열어 주세요.';
  else if (e instanceof LoadError) note.textContent = '파일을 다 받지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.';
  else note.textContent = '장면을 여는 중에 문제가 생겼습니다. 다시 시도해 주세요.';
  go.disabled = false;
  go.textContent = '다시 시도';
  go.onclick = (ev) => {
    ev.stopImmediatePropagation();
    location.reload();
  };
}

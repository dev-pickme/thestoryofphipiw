// Arrow navigation stays inside the active menu; ranges retain native arrow controls.
export function installKeyboardNavigation(manager) {
 document.addEventListener('keydown', event => {
  if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  if (event.target.matches('input[type=range]') && ['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  const modal = document.querySelector('#modal');
  if (!modal.childElementCount && document.querySelector('.run-canvas')) return;
  const scope = modal.childElementCount ? modal : manager.root;
  const choices = [...scope.querySelectorAll('button:not(:disabled), input:not(:disabled)')].filter(node => node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden');
  if (!choices.length) return;
  event.preventDefault();
  const direction = ['ArrowUp', 'ArrowLeft'].includes(event.key) ? -1 : 1;
  const index = choices.indexOf(document.activeElement);
  choices[index < 0 ? (direction > 0 ? 0 : choices.length - 1) : (index + direction + choices.length) % choices.length].focus({ preventScroll: true });
 });
}

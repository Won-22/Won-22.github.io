let unsaved = false;

export function setUnsaved(v: boolean) {
  unsaved = v;
}

export function confirmLeave(): boolean {
  return !unsaved || window.confirm('저장하지 않은 변경이 있습니다. 나갈까요?');
}

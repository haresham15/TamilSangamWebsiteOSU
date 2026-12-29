import { useState } from "react";

/** 1 when the selected index last moved right, -1 when it moved left, 0 before the first change. */
export function useSwapDirection(index: number): -1 | 0 | 1 {
  const [state, setState] = useState<{ index: number; direction: -1 | 0 | 1 }>({ index, direction: 0 });
  if (state.index !== index) setState({ index, direction: index > state.index ? 1 : -1 });
  return state.direction;
}

"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

/**
 * Catches errors thrown by a hero scene (shader compile, asset load, a bad frame callback).
 * drei's <View> renders its children in the shared canvas's React root, so this must sit
 * INSIDE the View: a DOM boundary around <View> never sees those errors, and without one a
 * single failing scene unmounts the whole canvas root and every other route's scene with it.
 */
export class SceneErrorBoundary extends Component<
  { label: string; onError?: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[${this.props.label}] scene failed, falling back to the static poster:`, error, info.componentStack);
    this.props.onError?.();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

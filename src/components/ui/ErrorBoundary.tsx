import { Component, type ReactNode } from 'react'

/** Se a cena 3D falhar (driver, memória), mostra a versão estática em vez de uma tela vazia. */
export class ErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    console.warn('[Model Gaming] Cena 3D indisponível, exibindo versão estática.', error)
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

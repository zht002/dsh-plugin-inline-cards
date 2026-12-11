import React from 'react';
import { S } from '../themes/tokens.js';
export function errBox(head, body) {
  return React.createElement('div', { style: S.err }, [
    React.createElement('div', { key: 'h', style: { fontWeight: 600, marginBottom: '4px' } }, head),
    React.createElement('div', { key: 'b', style: { opacity: 0.75 } }, body),
  ]);
}

export class FenceBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false, msg: '' };
  }
  static getDerivedStateFromError(error) {
    return { failed: true, msg: String(error && error.message ? error.message : error) };
  }
  render() {
    if (this.state.failed) {
      return errBox('这个围栏渲染失败，已降级', this.state.msg + '\n\n原始内容：\n' + String(this.props.code || '').slice(0, 300));
    }
    return this.props.children;
  }
}

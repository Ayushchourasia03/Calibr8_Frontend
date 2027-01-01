import { Component } from 'react';
import { ErrorState } from './Feedback';

/** Keeps a crash inside one panel: the rest of the page (and the code being typed) stays alive. */
export class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(prev) {
    if (this.state.failed && prev.resetKey !== this.props.resetKey) this.setState({ failed: false });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <ErrorState error={{ message: this.props.message ?? 'This panel ran into a problem. Your code is safe.' }} onRetry={() => this.setState({ failed: false })} />;
  }
}

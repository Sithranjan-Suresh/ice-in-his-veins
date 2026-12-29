import { Component } from "react";

// Last line of defense: if any part of the film throws (bad data, a canvas
// edge case), visitors see a message and a reload
// button instead of a blank page.
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("Ice in His Veins crashed:", error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 16,
          padding: 24,
          textAlign: "center",
          background: "#04070d",
          color: "#e6f1ff",
          fontFamily: "Inter, system-ui, sans-serif",
        }}
      >
        <p style={{ fontSize: 13, letterSpacing: "0.2em", textTransform: "uppercase", opacity: 0.6 }}>
          Something broke the ice
        </p>
        <p style={{ maxWidth: 480, color: "#8fa8c7" }}>
          The page hit an unexpected error. Try reloading it.
        </p>
        <button
          onClick={() => window.location.reload()}
          style={{
            padding: "12px 28px",
            border: "1px solid rgba(103,232,249,0.5)",
            background: "transparent",
            color: "#67e8f9",
            cursor: "pointer",
            fontSize: 14,
          }}
        >
          Reload
        </button>
      </div>
    );
  }
}

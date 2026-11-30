export const Drawing = () => (
  <canvas
    ref={(canvas: HTMLCanvasElement) => {
      canvas.width = 10
    }}
  />
)

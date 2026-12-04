export default function Skeleton({
  width = '100%',
  height = '16px',
  circle = false,
  className = '',
  style = {},
}) {
  return (
    <div
      className={`ui-skeleton ${circle ? 'ui-skeleton-circle' : ''} ${className}`.trim()}
      style={{ width, height, ...style }}
      aria-hidden="true"
    />
  );
}

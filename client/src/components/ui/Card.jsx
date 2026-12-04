export function Card({
  children,
  padded = true,
  hoverable = false,
  className = '',
  ...props
}) {
  const classes = [
    'ui-card',
    padded ? 'ui-card-padded' : '',
    hoverable ? 'ui-card-hoverable' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, className = '' }) {
  return (
    <div className={`ui-card-header ${className}`.trim()}>
      <div>
        {title && <h2 className="ui-card-title">{title}</h2>}
        {subtitle && <p className="ui-card-subtitle">{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}

export default Card;

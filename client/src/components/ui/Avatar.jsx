const TONES = ['indigo', 'emerald', 'amber', 'sky'];

function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getTone(name) {
  if (!name) return TONES[0];
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return TONES[Math.abs(hash) % TONES.length];
}

export default function Avatar({ name = '', size = 'md', className = '' }) {
  const initials = getInitials(name);
  const tone = getTone(name);

  return (
    <span
      className={`ui-avatar ui-avatar-${size} ui-avatar-${tone} ${className}`.trim()}
      aria-label={name}
      title={name}
    >
      {initials}
    </span>
  );
}

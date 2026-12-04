export function Table({ children, className = '' }) {
  return (
    <div className={`ui-table-wrap ${className}`.trim()}>
      <table className="ui-table">{children}</table>
    </div>
  );
}

export default Table;

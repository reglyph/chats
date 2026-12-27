// Keep the column names from the Markdown source beside each value when a
// narrow article stacks table cells. The headings stay in the accessibility tree.
export default function tableLabels() {
  const elements = (node) =>
    node.children.filter((child) => child.type === 'element');
  const text = (node) => node.value ?? node.children.map(text).join('');
  return function visit(node) {
    if (node.tagName !== 'table') return node.children?.forEach(visit);

    const [head, body] = elements(node);
    if (head?.tagName !== 'thead' || body?.tagName !== 'tbody') return;
    const columns = elements(elements(head)[0]).map(text);
    const props = columns.join('|') === 'Prop|Type|Default|Description';
    node.properties.dataLayout = props ? 'props' : 'guide';
    // Some browsers drop native table roles for rows styled as grids.
    node.properties.role = 'table';
    for (const section of [head, body]) {
      section.properties.role = 'rowgroup';
      for (const row of elements(section)) {
        row.properties.role = 'row';
        elements(row).forEach((cell, index) => {
          cell.properties.role = section === head ? 'columnheader' : 'cell';
          if (section === body && !props)
            cell.properties.dataLabel = columns[index];
        });
      }
    }
  };
}

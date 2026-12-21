import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, GripVertical, Pencil } from 'react-bootstrap-icons';
import { HOME_BLOCK_LABELS, HomeBlockId, normalizeHomeBlockOrder } from '../config/home-blocks';

interface Props {
  savedOrder?: unknown;
  blocks: Partial<Record<HomeBlockId, React.ReactNode>>;
  onSaveOrder: (order: HomeBlockId[]) => Promise<void>;
}

export default function HomeBlockGrid({ savedOrder, blocks, onSaveOrder }: Props) {
  const orderKey = normalizeHomeBlockOrder(savedOrder).join(',');
  const [order, setOrder] = useState(() => normalizeHomeBlockOrder(savedOrder));
  const [saved, setSaved] = useState(order);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dragged, setDragged] = useState<HomeBlockId | null>(null);
  const [dropTarget, setDropTarget] = useState<HomeBlockId | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const nextOrder = normalizeHomeBlockOrder(orderKey.split(','));
    setOrder(nextOrder);
    setSaved(nextOrder);
    setEditing(false);
    setAnnouncement('');
    setError('');
  }, [orderKey]);

  const visibleOrder = order.filter(id => blocks[id] != null && blocks[id] !== false);
  // Keep saved desktop slots, but read down the left column before the right.
  const leftColumn = visibleOrder.filter((_, index) => index % 2 === 0);
  const rightColumn = visibleOrder.filter((_, index) => index % 2 === 1);
  const readingOrder = [...leftColumn, ...rightColumn];

  const moveBlock = (source: HomeBlockId, target: HomeBlockId) => {
    if (!editing || saving || source === target || !readingOrder.includes(target)) return;
    const nextReadingOrder = [...readingOrder];
    nextReadingOrder.splice(nextReadingOrder.indexOf(source), 1);
    nextReadingOrder.splice(readingOrder.indexOf(target), 0, source);
    const nextVisibleOrder: HomeBlockId[] = [];
    for (let index = 0; index < leftColumn.length; index += 1) {
      nextVisibleOrder.push(nextReadingOrder[index]);
      const rightBlock = nextReadingOrder[index + leftColumn.length];
      if (rightBlock) nextVisibleOrder.push(rightBlock);
    }
    let visibleIndex = 0;
    setOrder(order.map(id => visibleOrder.includes(id) ? nextVisibleOrder[visibleIndex++] : id));
    setError('');
    const visiblePosition = nextReadingOrder.indexOf(source) + 1;
    setAnnouncement(`${HOME_BLOCK_LABELS[source]} moved to position ${visiblePosition} of ${readingOrder.length}.`);
  };

  const saveLayout = async () => {
    setSaving(true);
    setError('');
    try {
      await onSaveOrder(order);
      setSaved(order);
      setEditing(false);
      setAnnouncement('Homepage layout saved.');
    } catch {
      setError('Your layout could not be saved. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return <>
    {editing && <p id="home-layout-help" className="today-layout-help">Use the arrows to change the order.<span className="today-drag-help"> You can also drag the handles.</span></p>}
    <p role="status" className="visually-hidden">{announcement}</p>
    <div className={`today-grid${editing ? ' today-grid-editing' : ''}`}>
      {readingOrder.map((id, index) => <section
        key={id}
        aria-label={`${HOME_BLOCK_LABELS[id]} block`}
        className={`today-block today-column${id === rightColumn[0] ? ' today-block-column-start' : ''}${dragged === id ? ' today-block-dragging' : ''}${dropTarget === id ? ' today-block-drop-target' : ''}`}
        onDragOver={event => {
          if (!dragged || dragged === id || saving) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = 'move';
          setDropTarget(id);
        }}
        onDragLeave={event => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropTarget(current => current === id ? null : current);
        }}
        onDrop={event => {
          if (!dragged || saving) return;
          event.preventDefault();
          moveBlock(dragged, id);
          setDragged(null);
          setDropTarget(null);
        }}
      >
        {editing && <div className="today-block-controls" role="group" aria-label={`Rearrange ${HOME_BLOCK_LABELS[id]}`}>
          <button type="button" className="today-block-drag-handle" draggable={!saving} disabled={saving}
            aria-label={`Drag ${HOME_BLOCK_LABELS[id]}`} aria-describedby="home-layout-help"
            onDragStart={event => {
              event.dataTransfer.effectAllowed = 'move';
              event.dataTransfer.setData('text/plain', id);
              const block = event.currentTarget.closest('.today-block');
              if (block) event.dataTransfer.setDragImage(block, 24, 24);
              setDragged(id);
            }}
            onDragEnd={() => { setDragged(null); setDropTarget(null); }}
          ><GripVertical aria-hidden="true" /></button>
          <span>{HOME_BLOCK_LABELS[id]}</span>
          <button type="button" disabled={saving || index === 0} aria-label={`Move ${HOME_BLOCK_LABELS[id]} earlier`} onClick={() => moveBlock(id, readingOrder[index - 1])}><ArrowUp aria-hidden="true" /></button>
          <button type="button" disabled={saving || index === readingOrder.length - 1} aria-label={`Move ${HOME_BLOCK_LABELS[id]} later`} onClick={() => moveBlock(id, readingOrder[index + 1])}><ArrowDown aria-hidden="true" /></button>
        </div>}
        {blocks[id]}
      </section>)}
    </div>
    <div className="today-layout-toolbar" role="group" aria-label="Homepage layout controls">
      {error && <p role="alert" className="today-layout-error">{error}</p>}
      <div className="today-layout-actions">
        {editing ? <>
          <button type="button" disabled={saving} onClick={() => {
            setOrder(saved);
            setEditing(false);
            setError('');
            setAnnouncement('Layout changes cancelled.');
          }}>Cancel</button>
          <button type="button" className="today-layout-save" disabled={saving} onClick={saveLayout}>{saving ? 'Saving…' : 'Save layout'}</button>
        </> : <button type="button" aria-label="Edit homepage layout" onClick={() => { setEditing(true); setAnnouncement(''); }}><Pencil aria-hidden="true" /> Edit</button>}
      </div>
    </div>
  </>;
}

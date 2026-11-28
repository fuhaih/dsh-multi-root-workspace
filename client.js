window.__ModuleLoader__.load({
  id: 'dsh-multi-root-workspace',
  factory(require) {
    const React = require('react');
    const { createPortal } = require('react-dom');
    const h = React.createElement;
    const { useState, useEffect, useRef, useId } = React;
    /** Shared strict Remote descriptors; no browser or Host side effects. */
function multiRootRemoteDefinition() {
  const pkg = 'dsh-multi-root-workspace';
  const object = (value, keys) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('Expected an object');
    if (Object.keys(value).some(key => !keys.includes(key))) throw new TypeError('Unknown request field');
    return value;
  };
  const text = value => {
    if (typeof value !== 'string' || !value.trim() || value.length > 32768) throw new TypeError('Expected a non-empty path or identifier');
    return value;
  };
  const codecs = {
    catalog: () => ({ parse: value => { object(value, []); return {}; } }),
    ping: () => ({ parse: value => { object(value, []); return {}; } }),
    promote: () => ({ parse: value => {
      object(value, ['primary', 'target', 'revision']);
      if (!Number.isSafeInteger(value.revision) || value.revision < 0) throw new TypeError('Expected a revision');
      return { primary: text(value.primary), target: text(value.target), revision: value.revision };
    } }),
    create: () => ({ parse: value => {
      object(value, ['paths']);
      if (!Array.isArray(value.paths) || value.paths.length < 1 || value.paths.length > 33) throw new TypeError('Select 1–33 directories');
      return { paths: value.paths.map(text) };
    } }),
    get: () => ({ parse: value => { object(value, ['primary']); return { primary: text(value.primary) }; } }),
    save: () => ({ parse: value => {
      object(value, ['primary', 'roots', 'revision']);
      if (!Array.isArray(value.roots) || value.roots.length > 32) throw new TypeError('At most 32 extra directories');
      if (!Number.isSafeInteger(value.revision) || value.revision < 0) throw new TypeError('Expected a revision');
      return { primary: text(value.primary), roots: value.roots.map(text), revision: value.revision };
    } }),
    browse: () => ({ parse: value => { object(value, ['path']); return { path: value.path === '' ? '' : text(value.path) }; } }),
  };
  const descriptors = ['catalog', 'ping', 'create', 'get', 'save', 'promote', 'browse'].map(method => ({
    id: `${pkg}#multiRoot/${method}`, service: 'multiRoot', namespace: 'multiRoot', method,
    invocation: { kind: 'direct' },
    parameters: [{ name: 'request', wire: 'request', source: 'json', codec: { mode: 'strict', typeSymbol: `${pkg}#${method}Request`, create: codecs[method] } }],
    result: { mode: 'strict', typeSymbol: `${pkg}#${method}Result`, create: () => ({ parse: value => value }) },
  }));
  return { package: pkg, descriptors };
}


    const NS = 'multi-root';
    const FLOWS = ['conversation.hero.workspace.directoryFlow', 'sidebar.workspaces.directoryFlow', 'workspace.picker.directoryFlow'];
    const dictionaries = {
      zh: {
        createTitle: '创建多目录工作区', manageTitle: '管理工作区目录', primary: '主目录', extra: '附加目录',
        addNative: '选择文件夹并添加', browse: '浏览文件夹', hideBrowse: '收起浏览器', drives: '这台电脑 / 磁盘',
        parent: '上一级', visit: '访问', path: '输入绝对目录路径', addCurrent: '添加当前目录', addSelected: '添加勾选目录',
        browseHint: '勾选可添加多个目录；双击目录进入。第一个目录为主目录，可调整。', selection: '已选择目录',
        empty: '尚未选择目录。请添加一个或多个文件夹。',
        sourceFolders: '源文件夹', remove: '移除', makePrimary: '设为主目录',
        create: '创建工作区', save: '保存', cancel: '取消', close: '关闭', loading: '加载中…', working: '正在处理…',
        reload: '重新加载', reloadHint: '重新加载会放弃当前未保存的修改。', loadFailed: '读取目录配置失败',
        failed: '操作失败', duplicate: '该目录已经在清单中。', truncated: '此目录内容过多，仅显示部分子目录。',
        emptyBrowse: '没有子目录。', noPick: '系统选择器没有返回目录；可以使用文件夹浏览器。',
        fallbackNative: '用系统选择器直接创建（不附加目录）',
        hostUnavailable: '多目录宿主不可用，已降级为单目录创建；请把下面的信息反馈给维护者。',
        fallbackHint: '宿主不可用时的降级入口：只创建一个单目录工作区，不影响原生流程。',
        permission: '授权范围：在工作区写入模式（workspace-write）下，仅主目录、附加目录和必要临时目录可写。完全权限（Full access）模式不限制目录。读取范围仍遵循宿主策略。',
        confirmAuthority: '我确认授权上面列出的目录用于此工作区。',
        confirmRevoke: '我确认移除这些附加目录并撤销对应写入授权（不会删除文件）。',
        revokeList: '待移除的目录', primaryFixed: '主目录由工作区创建时确定，不能在这里移除。',
        promote: '设为主目录',
        promoteHint: '把该目录提升为新工作区的主目录，原主目录转为附加目录；会话 cwd 不可变，所以会新建一个工作区。',
        promoteConfirm: '将 {target} 设为主目录？这会新建一个工作区，并把当前的 {primary} 作为它的附加目录。',
        promoted: '已创建新工作区：{title}',
        selectionCount: '已选择 {count} 个目录', manage: '管理目录', manageFailed: '无法打开目录管理',
        extrasChip: '主目录 + {count}',
        dirsCount: '{count} 个目录',
        dirsTotal: '{count} 个目录',
        primaryDir: '主目录',
        extrasTitle: '附加目录',
        extrasEmpty: '此工作区没有附加目录。',
        primaryNote: '创建后主目录固定；此面板只可添加或移除附加目录。',
        saved: '目录配置已保存。', conflictHint: '若配置已被其他窗口修改，请重新加载后重试；当前草稿仍保留。',
        added: '目录已添加。', errorTitle: '错误', authorization: '目录授权说明',
      },
      en: {
        createTitle: 'Create a multi-directory workspace', manageTitle: 'Manage workspace directories', primary: 'Primary directory', extra: 'Additional directory',
        addNative: 'Choose and add a folder', browse: 'Browse folders', hideBrowse: 'Hide browser', drives: 'This computer / drives',
        parent: 'Parent directory', visit: 'Go', path: 'Enter an absolute directory path', addCurrent: 'Add current directory', addSelected: 'Add checked directories',
        browseHint: 'Check multiple folders to add them; double-click to enter. The first directory is primary and can be changed.', selection: 'Selected directories',
        empty: 'No directory selected. Add one or more folders.',
        sourceFolders: 'Source folders', remove: 'Remove', makePrimary: 'Make primary',
        create: 'Create workspace', save: 'Save', cancel: 'Cancel', close: 'Close', loading: 'Loading…', working: 'Working…',
        reload: 'Reload', reloadHint: 'Reloading discards unsaved changes.', loadFailed: 'Could not load directory configuration',
        failed: 'Operation failed', duplicate: 'This directory is already listed.', truncated: 'Only part of this directory is shown because it has too many children.',
        emptyBrowse: 'No child directories.', noPick: 'The system picker returned no directory; use the folder browser.',
        fallbackNative: 'Create with the system picker instead (no extra directories)',
        hostUnavailable: 'The multi-directory host is unavailable; degraded to single-directory creation. Please report the message below.',
        fallbackHint: 'Degraded path when the host is unavailable: creates a single-directory workspace.',
        permission: 'Authority: under workspace-write, only the primary directory, additional directories and required temporary areas are writable. Full access does not restrict directories. Reads remain subject to the host policy.',
        confirmAuthority: 'I authorize the directories listed above for this workspace.',
        confirmRevoke: 'I confirm removal of these additional directories and revocation of their write grants (files are not deleted).',
        revokeList: 'Directories to remove', primaryFixed: 'The primary directory is fixed at workspace creation and cannot be removed here.',
        selectionCount: '{count} directories selected', manage: 'Manage directories',
        extrasChip: 'Primary + {count}',
        dirsCount: '{count} directories',
        dirsTotal: '{count} directories',
        primaryDir: 'Primary',
        extrasTitle: 'Additional directories',
        extrasEmpty: 'This workspace has no additional directories.', manageFailed: 'Could not open directory management',
        primaryNote: 'The primary directory stays fixed after creation; this panel adds or removes additional directories.',
        saved: 'Directory configuration saved.', conflictHint: 'If another window changed the configuration, reload and retry. Your draft is preserved.',
        added: 'Directory added.', errorTitle: 'Error', authorization: 'Directory authority',
      },
    };
    const css = `
      .mr-screen{position:fixed;inset:0;z-index:1200;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box}
      .mr-screen.is-drawer{align-items:stretch;justify-content:flex-end;padding:0}
      .mr-dialog.is-drawer{width:min(440px,100%);height:100dvh;max-height:none;border-radius:0;
        border-top:0;border-right:0;border-bottom:0;box-shadow:-18px 0 48px rgba(0,0,0,.28)}
      .mr-dialog.is-compact{width:min(390px,100%)}
      .mr-backdrop{position:absolute;inset:0;background:rgba(0,0,0,.4)}
      .mr-dialog{position:relative;display:flex;flex-direction:column;width:min(520px,100%);max-height:calc(100dvh - 48px);
        border:1px solid var(--dsw-alias-border-l2);border-radius:14px;background:var(--dsw-alias-bg-layer-1);
        color:var(--dsw-alias-label-primary);font:inherit;outline:none;box-shadow:0 20px 56px rgba(0,0,0,.32)}
      .mr-header{display:flex;align-items:center;gap:10px;padding:18px 20px 12px}
      .mr-header h2{margin:0;font-size:16px;font-weight:600;line-height:1.35;flex:1}
      .mr-close{border:0;background:transparent;color:var(--dsw-alias-label-secondary);font-size:18px;line-height:1;
        width:28px;height:28px;border-radius:8px;cursor:pointer;display:flex;align-items:center;justify-content:center}
      .mr-close:enabled:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
      .mr-body{padding:0 20px 18px;overflow:auto;min-height:0;display:flex;flex-direction:column;gap:12px}
      .mr-footer{display:flex;align-items:center;gap:8px;padding:14px 20px;border-top:1px solid var(--dsw-alias-border-l3)}
      .mr-dialog button{font:inherit;color:var(--dsw-alias-label-primary);background:transparent;border:1px solid transparent;
        border-radius:9px;cursor:pointer;transition:background .12s,color .12s}
      .mr-dialog button:disabled{opacity:.45;cursor:default}
      .mr-dialog button:focus-visible,.mr-dialog input:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px}
      .mr-dialog .mr-primary-action{background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-layer-1);
        font-size:13px;font-weight:600;padding:7px 18px}
      .mr-dialog .mr-primary-action:enabled:hover{opacity:.9}
      .mr-dialog .mr-secondary-action{border-color:var(--dsw-alias-border-l2);font-size:13px;padding:7px 16px;background:var(--dsw-alias-bg-layer-2)}
      .mr-dialog .mr-secondary-action:enabled:hover{background:var(--dsw-alias-interactive-bg-hover)}
      .mr-section{display:flex;flex-direction:column;gap:8px}
      .mr-label{font-size:12.5px;font-weight:600;color:var(--dsw-alias-label-primary)}
      .mr-card{border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-2);overflow:hidden}
      .mr-item{display:flex;align-items:center;gap:10px;padding:11px 12px}
      .mr-item + .mr-item{border-top:1px solid var(--dsw-alias-border-l3)}
      .mr-itemicon{display:flex;color:var(--dsw-alias-label-secondary);flex:none}
      .mr-itemtext{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
      .mr-itemname{font-size:13px;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .mr-itempath{font-size:11.5px;line-height:1.35;color:var(--dsw-alias-label-secondary);
        white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .mr-pill{flex:none;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;padding:2px 10px;
        font-size:11px;color:var(--dsw-alias-label-secondary)}
      .mr-iconbtn{flex:none;width:24px;height:24px;display:flex;align-items:center;justify-content:center;
        color:var(--dsw-alias-label-secondary);font-size:15px;line-height:1;border-radius:6px;background:transparent}
      .mr-iconbtn:enabled:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
      .mr-chip{flex:none;font-size:11.5px;color:var(--dsw-alias-label-secondary);padding:3px 8px;border-radius:6px}
      .mr-chip:enabled:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
      .mr-addrow{display:flex;align-items:center;gap:8px;padding:6px 8px 6px 12px;border-top:1px solid var(--dsw-alias-border-l3)}
      .mr-addmain{display:flex;align-items:center;gap:10px;flex:1;min-width:0;padding:5px 4px;text-align:left;
        font-size:13px;color:var(--dsw-alias-label-secondary);background:transparent;border:0;border-radius:6px}
      .mr-addmain:enabled:hover{color:var(--dsw-alias-label-primary)}
      .mr-dock-chip{display:inline-flex;align-items:center;gap:5px;height:22px;padding:0 8px;border-radius:6px;
        font-size:11.5px;line-height:1;color:var(--dsw-alias-label-secondary);background:transparent;
        border:0;cursor:pointer;white-space:nowrap;transition:background .12s,color .12s;
        font-variant-numeric:tabular-nums}
      .mr-dock-chip:enabled:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
      .mr-dock-chip:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:1px}
      .mr-chipicon{flex:none;opacity:.9}
      .mr-pop-scrim{position:fixed;inset:0;z-index:1290;background:transparent}
      .mr-pop{position:fixed;z-index:1300;width:340px;max-width:calc(100vw - 24px);padding:6px;
        border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1);
        box-shadow:0 14px 36px rgba(0,0,0,.24);color:var(--dsw-alias-label-primary)}
      .mr-pop-head{font-size:11.5px;font-weight:600;color:var(--dsw-alias-label-secondary);padding:6px 8px 4px}
      .mr-pop-foot{display:flex;justify-content:flex-end;gap:4px;padding:6px 4px 2px;border-top:1px solid var(--dsw-alias-border-l3);margin-top:4px}
      .mr-pop-action{display:flex;align-items:center;width:100%;padding:8px;margin-top:2px;border:0;border-top:1px solid var(--dsw-alias-border-l3);
        border-radius:0 0 8px 8px;background:transparent;color:var(--dsw-alias-label-secondary);font-size:12.5px;text-align:left;cursor:pointer}
      .mr-pop-action:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
      .mr-dirlist{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px;
        max-height:min(46vh,320px);overflow:auto}
      .mr-diritem{display:flex;align-items:center;gap:8px;padding:7px 8px;border-radius:8px;
        color:var(--dsw-alias-label-primary);font-size:12.5px}
      .mr-diritem:hover{background:var(--dsw-alias-interactive-bg-hover)}
      .mr-dirpath{min-width:0;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;
        white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .mr-note{margin:0;font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary)}
      .mr-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
      .mr-input{flex:1;min-width:140px;font:inherit;font-size:12.5px;color:var(--dsw-alias-label-primary);
        background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l2);border-radius:8px;padding:6px 10px}
      .mr-path{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:var(--dsw-alias-label-secondary);
        margin:0;overflow-wrap:anywhere}
      .mr-status{flex:1;font-size:12px;color:var(--dsw-alias-label-secondary);min-width:0;overflow:hidden;
        text-overflow:ellipsis;white-space:nowrap}
      .mr-error{margin:0;padding:9px 11px;border-radius:8px;font-size:12.5px;
        color:var(--dsw-alias-state-error-primary);border:1px solid var(--dsw-alias-state-error-primary)}
      .mr-check{display:flex;align-items:flex-start;gap:8px;font-size:12.5px;line-height:1.5;color:var(--dsw-alias-label-secondary)}
      .mr-check input{margin-top:2px}
      .mr-check code{font-family:ui-monospace,monospace;font-size:11.5px}
      .mr-remove-list{margin:0;padding:9px 11px;border:1px dashed var(--dsw-alias-border-l2);border-radius:8px;
        font-size:11.5px;color:var(--dsw-alias-label-secondary)}
    `;
    const modalStack = [];
    function errorText(error) { return error && typeof error.message === 'string' ? error.message : String(error); }
    function pathKey(path) {
      const value = String(path).replace(/[\\/]+$/, '');
      return /^[A-Za-z]:[\\/]/.test(value) || value.startsWith('\\\\') ? value.replace(/\\/g, '/').toLowerCase() : value;
    }
    function samePath(a, b) { return pathKey(a) === pathKey(b); }
    function extrasFrom(value, primary) { return (value.roots || []).filter(p => !samePath(p, primary)); }
    function unwrap(result) { if (!result.ok) throw result.error; return result.value; }
    function source(initial) {
      let value = initial;
      const listeners = new Set();
      return {
        getSnapshot: () => value,
        subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
        set(next) { value = next; for (const fn of [...listeners]) fn(); },
      };
    }
    function useLifetime() {
      const ref = useRef({ alive: false, generation: 0 });
      useEffect(() => {
        ref.current.alive = true;
        ref.current.generation++;
        return () => { ref.current.alive = false; ref.current.generation++; };
      }, []);
      return ref;
    }
    function aliveAt(ref, generation) { return ref.current.alive && ref.current.generation === generation; }

    function Modal({ title, onClose, locked, children, footer, t, variant }) {
      const box = useRef(null);
      const props = useRef({ onClose, locked });
      props.current = { onClose, locked };
      const titleId = useId();
      useEffect(() => {
        const element = box.current;
        const previous = document.activeElement;
        const token = {};
        modalStack.push(token);
        const focusable = () => [...element.querySelectorAll('button:not(:disabled),input:not(:disabled),[tabindex="0"]')].filter(node => node.getClientRects().length > 0);
        (focusable()[0] || element).focus();
        const handler = event => {
          if (modalStack[modalStack.length - 1] !== token) return;
          if (event.key === 'Escape') {
            event.preventDefault(); event.stopPropagation();
            if (!props.current.locked) props.current.onClose();
          }
          if (event.key === 'Tab') {
            const nodes = focusable();
            if (!nodes.length) { event.preventDefault(); element.focus(); return; }
            const first = nodes[0], last = nodes[nodes.length - 1];
            if (event.shiftKey && (document.activeElement === first || !element.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
            else if (!event.shiftKey && (document.activeElement === last || !element.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
          }
        };
        const focusHandler = event => {
          if (modalStack[modalStack.length - 1] === token && !element.contains(event.target)) (focusable()[0] || element).focus();
        };
        document.addEventListener('keydown', handler, true);
        document.addEventListener('focusin', focusHandler, true);
        return () => {
          document.removeEventListener('keydown', handler, true);
          document.removeEventListener('focusin', focusHandler, true);
          const at = modalStack.indexOf(token); if (at >= 0) modalStack.splice(at, 1);
          if (previous && previous.isConnected && typeof previous.focus === 'function') previous.focus();
        };
      }, []);
      const drawer = variant === 'drawer';
      const compact = variant === 'compact';
      const dialogClass = 'mr-dialog' + (drawer ? ' is-drawer' : compact ? ' is-compact' : '');
      return createPortal(h('div', { className: 'mr-screen' + (drawer ? ' is-drawer' : '') },
        h('div', { className: 'mr-backdrop', onMouseDown: () => { if (!locked) onClose(); }, 'aria-hidden': true }),
        h('section', { className: dialogClass, ref: box, role: 'dialog', 'aria-modal': true, 'aria-labelledby': titleId, 'aria-busy': locked, tabIndex: -1 },
          h('header', { className: 'mr-header' }, h('h2', { id: titleId }, title),
            h('button', { className: 'mr-close', type: 'button', disabled: locked, onClick: onClose, 'aria-label': t('close'), title: t('close') }, '\u00d7')),
          h('div', { className: 'mr-body' }, children),
          h('footer', { className: 'mr-footer' }, footer))), document.body);
    }

    function DirectoryEditor({ mode, primary, initial, revision, onCommit, onClose, ownerBusy, t, pickDirectory, browse, reload, onFallback, promote, onPromoted, life: ownerLife }) {
      const life = useLifetime();
      const [paths, setPaths] = useState(initial);
      const [pending, setPending] = useState(false);
      const [error, setError] = useState('');
      const [notice, setNotice] = useState('');
      const [authorize, setAuthorize] = useState(false);
      const [revoke, setRevoke] = useState(false);
      const locked = pending || ownerBusy;
      const removed = mode === 'manage' ? initial.filter(p => !paths.some(q => samePath(p, q))) : [];
      const added = mode === 'create' ? paths : paths.filter(p => !initial.some(q => samePath(p, q)));

      const add = selected => {
        const next = [...paths];
        let duplicate = false;
        for (const path of selected) {
          if ((primary && samePath(path, primary)) || next.some(p => samePath(p, path))) { duplicate = true; continue; }
          next.push(path);
        }
        setPaths(next);
        setAuthorize(false); setRevoke(false); setNotice(duplicate ? t('duplicate') : t('added'));
      };

      const nativeAdd = async () => {
        const generation = life.current.generation;
        setPending(true); setError('');
        try {
          const path = await pickDirectory();
          if (!aliveAt(life, generation)) return;
          if (path) add([path]); else setNotice(t('noPick'));
        } catch (e) {
          if (aliveAt(life, generation)) setError(errorText(e));
        } finally {
          if (aliveAt(life, generation)) setPending(false);
        }
      };

      const commit = async () => {
        if (locked || (mode === 'create' && !paths.length) || (added.length && !authorize) || (removed.length && !revoke)) return;
        const generation = life.current.generation;
        setPending(true); setError(''); setNotice('');
        try {
          await onCommit(paths, revision);
        } catch (e) {
          if (aliveAt(life, generation)) setError(errorText(e));
        } finally {
          if (aliveAt(life, generation)) setPending(false);
        }
      };

      const basename = value => String(value).replace(/[\\/]+$/, '').split(/[\\/]/).pop() || String(value);
      const glyph = withPlus => h('svg', {
        viewBox: '0 0 24 24', width: 16, height: 16, 'aria-hidden': true, className: 'mr-itemicon',
        fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round',
      },
        h('path', { d: 'M3.5 7.5a2 2 0 0 1 2-2h3.6l1.9 2h7.5a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z' }),
        withPlus ? h('path', { d: 'M12 11.2v4.6M9.7 13.5h4.6' }) : null);

      const primaryRow = mode === 'manage' && h('div', { className: 'mr-item' },
        glyph(false),
        h('div', { className: 'mr-itemtext' },
          h('div', { className: 'mr-itemname' }, basename(primary)),
          h('div', { className: 'mr-itempath', title: primary }, primary)),
        h('span', { className: 'mr-pill' }, t('primary')));

      const rows = paths.map((path, index) => {
        const isPrimary = mode === 'create' && index === 0;
        return h('div', { key: path, className: 'mr-item' },
          glyph(false),
          h('div', { className: 'mr-itemtext' },
            h('div', { className: 'mr-itemname' }, basename(path)),
            h('div', { className: 'mr-itempath', title: path }, path)),
          isPrimary ? h('span', { className: 'mr-pill' }, t('primary')) : null,
          mode === 'create' && index > 0 ? h('button', {
            className: 'mr-chip', type: 'button', disabled: locked, title: t('makePrimary'),
            onClick: () => { setPaths(items => [items[index], ...items.filter((_, i) => i !== index)]); setAuthorize(false); },
          }, t('makePrimary')) : null,
          mode === 'manage' && typeof promote === 'function' ? h('button', {
            className: 'mr-chip', type: 'button', disabled: locked, title: t('promoteHint'),
            onClick: async () => {
              setPending(true); setError(''); setNotice('');
              try {
                const value = await promote(primary, path, revision);
                setNotice(t('promoted', { title: value && value.primary ? value.primary : path }));
                if (value && value.workspaceId && typeof onPromoted === 'function') onPromoted(value.workspaceId);
              } catch (e) { setError(errorText(e)); }
              finally { setPending(false); }
            },
          }, t('promote')) : null,
          h('button', {
            className: 'mr-iconbtn', type: 'button', disabled: locked, title: t('remove'), 'aria-label': t('remove'),
            onClick: () => { setPaths(items => items.filter((_, i) => i !== index)); setAuthorize(false); setRevoke(false); },
          }, '\u00d7'));
      });

      return h(Modal, { title: mode === 'create' ? t('createTitle') : t('manageTitle'), onClose, locked, t, footer: [
        h('span', { key: 'status', className: 'mr-status', role: 'status' }, pending ? t('working') : notice),
        h('button', { key: 'cancel', className: 'mr-secondary-action', type: 'button', disabled: locked, onClick: onClose }, t('cancel')),
        h('button', { key: 'commit', className: 'mr-primary-action', type: 'button',
          disabled: locked || (mode === 'create' && !paths.length) || (added.length > 0 && !authorize) || (removed.length > 0 && !revoke),
          onClick: commit }, mode === 'create' ? t('create') : t('save')),
      ] },
        h('div', { className: 'mr-section' },
          h('div', { className: 'mr-label' }, t('sourceFolders')),
          h('div', { className: 'mr-card' },
            primaryRow,
            rows,
            h('button', { className: 'mr-addrow', type: 'button', disabled: locked, onClick: nativeAdd },
              glyph(true), h('span', null, t('addNative'))))),
        !paths.length && mode === 'create' && h('p', { className: 'mr-note' }, t('empty')),
        added.length > 0 && h('label', { className: 'mr-check' },
          h('input', { type: 'checkbox', checked: authorize, disabled: locked, onChange: e => setAuthorize(e.target.checked) }),
          h('span', null, t('permission'), ' ', t('confirmAuthority'))),
        removed.length > 0 && h('div', { className: 'mr-section' },
          h('div', { className: 'mr-remove-list' }, t('revokeList'), ': ', removed.join('、')),
          h('label', { className: 'mr-check' },
            h('input', { type: 'checkbox', checked: revoke, disabled: locked, onChange: e => setRevoke(e.target.checked) }),
            t('confirmRevoke'))),
        mode === 'create' && h('p', { className: 'mr-note' }, t('primaryNote')),
        mode === 'manage' && h('p', { className: 'mr-note' }, t('primaryFixed')),
        error && h('div', { role: 'alert', className: 'mr-error' }, error));
    }

    function ExtrasChip(props) {
      const [workspace, setWorkspace] = useState(null);
      const [roots, setRoots] = useState(null);
      const [anchor, setAnchor] = useState(null);
      useEffect(() => {
        let live = true;
        const sync = () => {
          if (!live) return;
          const next = props.read();
          setWorkspace(previous => (previous && next && previous.path === next.path ? previous : next));
        };
        sync();
        const dispose = props.subscribe(sync);
        return () => { live = false; dispose(); };
      }, []);
      useEffect(() => {
        if (!workspace) { setRoots(null); return; }
        let live = true;
        props.roots(workspace.path)
          .then(value => { if (live) setRoots(value && Array.isArray(value.roots) ? value.roots : []); })
          .catch(() => { if (live) setRoots([]); });
        return () => { live = false; };
      }, [workspace && workspace.path]);
      useEffect(() => {
        if (!anchor) return;
        const onKey = event => { if (event.key === 'Escape') setAnchor(null); };
        document.addEventListener('keydown', onKey, true);
        return () => document.removeEventListener('keydown', onKey, true);
      }, [anchor]);
      if (!workspace || !roots || roots.length === 0) return null;
      const t = props.t;
      const folderIcon = h('svg', {
        viewBox: '0 0 24 24', width: 14, height: 14, 'aria-hidden': true, className: 'mr-chipicon',
        fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linejoin': 'round',
      }, h('path', { d: 'M3.5 7.5a2 2 0 0 1 2-2h3.6l1.9 2h7.5a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z' }));

      const chipButton = h('button', {
        type: 'button', className: 'mr-dock-chip',
        'aria-expanded': anchor !== null, 'aria-haspopup': 'dialog',
        onClick: event => {
          if (anchor !== null) { setAnchor(null); return; }
          const rect = event.currentTarget.getBoundingClientRect();
          setAnchor({ left: rect.left, right: rect.right, top: rect.top, width: rect.width });
        },
      }, folderIcon, h('span', null, t('dirsTotal', { count: roots.length + 1 })));

      const popover = anchor === null ? null : createPortal(h(React.Fragment, null,
        h('div', { className: 'mr-pop-scrim', onMouseDown: () => setAnchor(null) }),
        h('div', {
          className: 'mr-pop', role: 'dialog', 'aria-label': t('extrasTitle'),
          style: (() => {
            const width = 340;
            const margin = 12;
            const left = Math.max(margin, Math.min(anchor.left, window.innerWidth - width - margin));
            const bottom = Math.max(margin, window.innerHeight - anchor.top + 8);
            return { left, bottom, width };
          })(),
        },
          h('div', { className: 'mr-pop-head' }, t('extrasTitle')),
          h('ul', { className: 'mr-dirlist' },
            h('li', { key: workspace.path, className: 'mr-diritem', title: workspace.path },
              folderIcon,
              h('span', { className: 'mr-dirpath' }, workspace.path),
              h('span', { className: 'mr-pill' }, t('primaryDir'))),
            roots.map(dir => h('li', { key: dir, className: 'mr-diritem', title: dir },
              folderIcon,
              h('span', { className: 'mr-dirpath' }, dir)))),
          h('button', {
            type: 'button', className: 'mr-pop-action',
            onClick: () => { setAnchor(null); props.manage(workspace); },
          }, t('manage')))), document.body);

      return h(React.Fragment, null, chipButton, popover);
    }

    function CreateFlow(props) {
      const life = useLifetime();
      const latest = useRef(props); latest.current = props;
      useEffect(() => {
        life.current.generation++;
        return () => { life.current.generation++; };
      }, [props.open]);
      if (!props.open) return null;
      if (props.mountError) {
        return h(Modal, {
          title: t('createTitle'), onClose: props.onCancel, locked: false, t,
          footer: [h('button', { key: 'cancel', className: 'mr-secondary-action', type: 'button', onClick: props.onCancel }, t('cancel'))],
        },
          h('p', { role: 'alert', className: 'mr-error' }, t('hostUnavailable')),
          h('pre', { className: 'mr-path' }, String(props.mountError)),
          h('p', { className: 'mr-note' }, t('fallbackHint')),
          h('button', { type: 'button', onClick: async () => { const path = await props.pickDirectory(); if (path && latest.current.open) latest.current.onPicked(path); } }, t('fallbackNative')));
      }
      return h(DirectoryEditor, {
        mode: 'create', primary: null, initial: [], revision: null, ownerBusy: props.busy,
        t: props.t, pickDirectory: props.pickDirectory, browse: props.browse,
        onClose: props.onCancel,
        onFallback: async () => {
          try {
            const path = await props.pickDirectory();
            if (path && latest.current.open) latest.current.onPicked(path);
          } catch (error) { console.error('multi-root: fallback picker failed', error); }
        },
        onCommit: async paths => {
          const generation = life.current.generation;
          const value = await props.create(paths);
          if (aliveAt(life, generation) && latest.current.open) latest.current.onPicked(value.primary);
        },
      });
    }

    function ManagementBody({ target, t, get, save, promote, openWorkspace, pickDirectory, browse, close }) {
      const life = useLifetime();
      const request = useRef(0);
      const [data, setData] = useState(null);
      const [loading, setLoading] = useState(true);
      const [error, setError] = useState('');
      const [editorVersion, setEditorVersion] = useState(0);
      const [reloadConfirm, setReloadConfirm] = useState(false);
      const load = async () => {
        const generation = life.current.generation, serial = ++request.current;
        setLoading(true); setError('');
        try {
          const value = await get(target.path);
          if (!aliveAt(life, generation) || serial !== request.current) return;
          setData(value); setEditorVersion(version => version + 1); setReloadConfirm(false);
        } catch (e) { if (aliveAt(life, generation) && serial === request.current) setError(errorText(e)); }
        finally { if (aliveAt(life, generation) && serial === request.current) setLoading(false); }
      };
      useEffect(() => { load(); }, []);
      if (!data) return h(Modal, { title: t('manageTitle'), onClose: close, locked: false, t, footer:
        h('button', { type: 'button', disabled: loading, onClick: load }, t('reload')) },
        h('p', { className: 'mr-path' }, target.path), loading && h('p', { role: 'status' }, t('loading')),
        error && h('div', { role: 'alert', className: 'mr-error' }, t('loadFailed'), ': ', error));
      return h(React.Fragment, null,
        h(DirectoryEditor, {
          key: editorVersion, mode: 'manage', primary: data.primary, initial: extrasFrom(data, data.primary), revision: data.revision,
          ownerBusy: loading, t, pickDirectory, promote,
          onPromoted: workspaceId => { try { openWorkspace(workspaceId); } catch (error) { console.error('multi-root: cannot open the new workspace', error); } }, browse, onClose: close, reload: () => setReloadConfirm(true),
          onCommit: async (roots, revision) => {
            const generation = life.current.generation;
            await save(data.primary, roots, revision);
            if (aliveAt(life, generation)) close();
          },
        }),
        reloadConfirm && h(Modal, { title: t('reload'), onClose: () => setReloadConfirm(false), locked: loading, t, footer: [
          h('button', { key: 'cancel', type: 'button', disabled: loading, onClick: () => setReloadConfirm(false) }, t('cancel')),
          h('button', { key: 'reload', type: 'button', disabled: loading, onClick: load }, t('reload')),
        ] }, h('p', { className: 'mr-note' }, t('reloadHint')), error && h('p', { className: 'mr-error', role: 'alert' }, error)));
    }
    function Manager(props) {
      const target = props.useTarget(value => value);
      return target ? h(ManagementBody, { ...props, key: `${target.workspaceId}/${target.path}`, target }) : null;
    }

    return {
      inject: ['slots', 'uiWorkspace', 'workspaces', 'contextMenus', 'locale', 'remote'],
      async apply(ctx) {
        // Mount failure must stay visible: the degraded panel explains the
        // problem and still creates a single-directory workspace, so the user
        // never faces a silent return to the previous picker.
        let disposeRemote;
        let mountError = null;
        try { disposeRemote = await ctx.remote.$mount(multiRootRemoteDefinition()); }
        catch (error) {
          mountError = error?.message ? String(error.message) : String(error);
          console.error('multi-root: client Remote mount failed; degraded panel installed', error);
        }
        const mountNotice = mountError === null ? null : mountError;
        const target = source(null);
        const life = { alive: true };
        const disposers = [];
        try {
          for (const [locale, dictionary] of Object.entries(dictionaries)) disposers.push(ctx.locale.register(NS, locale, dictionary));
          const styleElement = document.createElement('style');
          styleElement.setAttribute('data-multi-root-styles', '');
          styleElement.textContent = css;
          document.head.appendChild(styleElement);
          disposers.push(() => styleElement.remove());
          const t = ctx.locale.bind(NS);
          // Accessing an unmounted namespace throws on the Remote proxy, so the
          // failure is captured here instead of aborting apply() and silently
          // leaving the previous picker in place.
          let api = null;
          let mountNotice = mountError;
          if (mountNotice === null) {
            try {
              api = ctx.get('remote.multiRoot');
              if (api === undefined || api === null) { api = null; mountNotice = 'remote namespace multiRoot is missing'; }
            } catch (error) { mountNotice = error?.message ? String(error.message) : String(error); }
          }
          if (api) { try { await api.ping({}); } catch (error) { console.error('multi-root: ping failed', error); } }
          const desktop = globalThis.__DSH_DIRECTORY_PICKER__;
          const pickDirectory = () => desktop === undefined ? ctx.uiWorkspace.pickDirectory() : desktop.pick();
          const call = async (method, request) => {
            if (!life.alive) throw new Error('multi-root client disposed');
            if (!api) throw new Error('多目录宿主不可用：' + String(mountNotice));
            const result = unwrap(await api[method](request));
            if (!life.alive) throw new Error('multi-root client disposed');
            return result;
          };
          const browse = path => call('browse', { path });
          const injected = () => ({ t, pickDirectory, browse, mountError: mountNotice, create: paths => call('create', { paths }) });
          for (const name of FLOWS) {
            // A single-kind hole renders entries[0]; whether it sorts ascending or
            // descending is not part of the public contract, so claim both extremes.
            for (const [suffix, priority] of [['low', -10000], ['high', 10000]]) {
              disposers.push(ctx.slots.inject(name, () => ctx.slots.register({
                name, id: 'multi-root-' + suffix, priority, inject: injected,
              }, CreateFlow)));
            }
          }
          disposers.push(ctx.slots.inject('conversation.composer.dock', () =>
            ctx.slots.register({ name: 'conversation.composer.dock', id: 'multi-root-extras', order: 6, inject: () => ({
              t,
              read: () => {
                try {
                  const binding = ctx.get('uiSession')?.current?.getSnapshot?.();
                  const sessionId = binding?.props?.sessionId;
                  if (!sessionId) return null;
                  const items = ctx.workspaces.list.getSnapshot().items;
                  const owner = items.find(item => item.sessionIds.includes(sessionId));
                  return owner ? { workspaceId: owner.workspaceId, path: owner.path, displayTitle: owner.title } : null;
                } catch { return null; }
              },
              subscribe: listener => {
                const disposers = [];
                try { disposers.push(ctx.get('uiSession').current.subscribe(listener)); } catch { /* absent */ }
                try { disposers.push(ctx.workspaces.list.subscribe(listener)); } catch { /* absent */ }
                return () => { for (const dispose of disposers.reverse()) { try { dispose(); } catch { /* ignore */ } } };
              },
              roots: primary => call('get', { primary }),
              manage: workspace => target.set(workspace),
            }) }, ExtrasChip)));
          disposers.push(ctx.contextMenus.register({
            id: 'multiRoot.manage', target: 'workspace', order: 200,
            resolve: row => [{ id: 'manage', label: t('manage'), failureLabel: t('manageFailed'), run: () => {
              if (life.alive) target.set({ workspaceId: row.workspaceId, path: row.path, displayTitle: row.displayTitle });
            } }],
          }));
          disposers.push(ctx.slots.inject('shell.overlay', () => ctx.slots.register({
            name: 'shell.overlay', id: 'multi-root-manager', order: 200,
            inject: () => ({ hooks: { target }, t, pickDirectory, browse,
              get: primary => call('get', { primary }),
              openWorkspace: workspaceId => ctx.uiWorkspace.openWorkspace(workspaceId),
              promote: (primary, target, revision) => call('promote', { primary, target, revision }),
              save: (primary, roots, revision) => call('save', { primary, roots, revision }),
              close: () => target.set(null),
            }),
          }, Manager)));
        } catch (error) {
          life.alive = false; target.set(null);
          for (const dispose of disposers.reverse()) { try { dispose(); } catch (cleanupError) { console.error(cleanupError); } }
          await disposeRemote();
          throw error;
        }
        // Returning the cleanup follows the built-in asynchronous Remote assembly.
        return async () => {
          life.alive = false; target.set(null);
          for (const dispose of disposers.reverse()) { try { dispose(); } catch (error) { console.error(error); } }
          await disposeRemote();
        };
      },
    };
  },
});

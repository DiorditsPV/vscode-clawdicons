'use strict';

// Pure helpers for the cross-window dynamic-key union. Kept free of vscode /
// fs / globalState so the divergence-elimination that fixes the multi-window
// bug can be tested directly: the whole point is that a worktree window and
// the main window must derive the SAME skill/custom lists from the shared
// (persisted) scan cache, so both write a byte-identical theme file.

/**
 * Refresh the persisted per-root scan cache for the roots a window can see,
 * and drop cache entries whose root no longer exists on disk.
 *
 * @param {Object<string,{skills:string[],custom:string[]}>} priorCache
 * @param {string[]} currentRoots roots this window can scan right now
 * @param {(root:string)=>{skills:string[],custom:string[]}} scan
 * @param {(root:string)=>boolean} exists
 * @returns {Object<string,{skills:string[],custom:string[]}>} new cache
 */
function mergeRootScans(priorCache, currentRoots, scan, exists) {
  const cache = { ...(priorCache || {}) };
  for (const root of currentRoots) {
    if (exists(root)) cache[root] = scan(root);
    else delete cache[root];
  }
  for (const root of Object.keys(cache)) {
    if (!exists(root)) delete cache[root];
  }
  return cache;
}

/**
 * Union the cached scans into sorted, deduped name lists.
 * @param {Object<string,{skills:string[],custom:string[]}>} cache
 * @param {{skills?:boolean, custom?:boolean}} want toggles
 * @returns {{skillNames:string[], customDirNames:string[]}}
 */
function unionNames(cache, want = {}) {
  const { skills: wantSkills = true, custom: wantCustom = true } = want;
  const skills = new Set();
  const custom = new Set();
  for (const scan of Object.values(cache || {})) {
    if (wantSkills) for (const s of scan.skills || []) skills.add(s);
    if (wantCustom) for (const c of scan.custom || []) custom.add(c);
  }
  return {
    skillNames: [...skills].sort(),
    customDirNames: [...custom].sort(),
  };
}

module.exports = { mergeRootScans, unionNames };

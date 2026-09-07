export function safeDesignName(name: string) {
  const cleaned = name.normalize('NFC').trim()
    // Control characters are invalid in Windows filenames.
    // oxlint-disable-next-line no-control-regex
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-')
    .replace(/[. ]+$/g, '') || '未命名设计';
  // Windows reserves device names even when followed by an extension.
  return /^(con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i.test(cleaned)
    ? `_${cleaned}` : cleaned;
}

export function planExportFolders<T extends { name: string }>(drafts: T[]) {
  const used = new Set<string>();
  return drafts.map(draft => {
    const base = safeDesignName(draft.name);
    let folderName = base;
    let suffix = 2;
    while (used.has(folderName.toLowerCase())) folderName = `${base} (${suffix++})`;
    used.add(folderName.toLowerCase());
    return { draft, folderName };
  });
}

type Directory<T> = {
  getDirectoryHandle(name: string, options: { create: boolean }): Promise<T>;
};

export async function createExportDirectory<T>(root: Directory<T>, name: string) {
  const base = safeDesignName(name);
  let folderName = base;
  let suffix = 2;
  for (;;) {
    try {
      await root.getDirectoryHandle(folderName, { create: false });
    } catch (error) {
      const kind = (error as { name?: string } | null)?.name;
      if (kind === 'NotFoundError') {
        const folder = await root.getDirectoryHandle(folderName, { create: true });
        return { folder, folderName };
      }
      // A file with this name also occupies the destination.
      if (kind !== 'TypeMismatchError') throw error;
    }
    folderName = `${base} (${suffix++})`;
  }
}

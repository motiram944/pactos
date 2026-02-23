import * as chokidar from 'chokidar';
import path from 'path';
import os from 'os';

export interface FileChangeEvent {
    filePath: string;
    eventType: 'add' | 'change';
    timestamp: number;
}

export class DirectoryObserver {
    private watcher: chokidar.FSWatcher;
    // Keep track of recent file changes in memory
    private recentChanges: FileChangeEvent[] = [];

    constructor(directoriesToWatch: string[]) {
        // Default to watching user's Downloads and Documents if not specified
        const defaultDirs = [
            path.join(os.homedir(), 'Downloads'),
            path.join(os.homedir(), 'Documents')
        ];

        const dirs = directoriesToWatch.length > 0 ? directoriesToWatch : defaultDirs;

        this.watcher = chokidar.watch(dirs, {
            ignored: /(^|[\/\\])\../, // ignore dotfiles
            persistent: true,
            depth: 2
        });

        this.watcher
            .on('add', (filePath: string) => this.recordChange('add', filePath))
            .on('change', (filePath: string) => this.recordChange('change', filePath));
    }

    private recordChange(eventType: 'add' | 'change', filePath: string) {
        this.recentChanges.push({
            filePath,
            eventType,
            timestamp: Date.now()
        });

        // Prune events older than 24 hours to prevent memory leaks
        const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
        this.recentChanges = this.recentChanges.filter(c => c.timestamp > oneDayAgo);
    }

    public getRecentModifications(since: number): FileChangeEvent[] {
        return this.recentChanges.filter(c => c.timestamp > since);
    }
}

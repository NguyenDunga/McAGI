/**
 * kubejs-globals.d.ts — typings for the KubeJS globals that KubeJS injects
 * at script load time (probejs typings for the pinned version are not
 * generated in this repo; main.ts declares `Java` the same way).
 *
 * Only the surface main.ts touches is declared — intentionally minimal,
 * handlers stay structural and casts happen at the call site.
 */

interface McagiEvent {
    getEntity(): unknown;
}

interface CommandRegistryEvent {
    commands: unknown;
    register(builder: unknown): unknown;
}

declare var EntityEvents: {
    spawned(cb: (event: McagiEvent) => void): void;
    death(cb: (event: McagiEvent) => void): void;
};

declare var PlayerEvents: {
    loggedIn(cb: (event: McagiEvent) => void): void;
    loggedOut(cb: (event: McagiEvent) => void): void;
};

/** KubeJS server-scope helper: run a vanilla command as the server console
 *  (main/chat.ts — effects + scenario steps + tellraw delivery). */
declare var Server: {
    runCommand(cmd: string): unknown;
};

declare var ServerEvents: {
    tick(cb: () => void): void;
    commandRegistry(cb: (event: CommandRegistryEvent) => void): void;
};

# Brightdesk Lists printing integration

Lists uses the dependency-free Brightdesk Printing adapter snapshot from `conz20/Brightdesk-Printing`. The source revision is recorded in `src/printing-package/UPSTREAM.json`.

The Electron main process registers sender-authorized IPC for configured queue listing, network discovery, user-selected WSD pairing, capabilities, operating-system printer settings and print submission. The context-isolated preload exposes only the six printing operations.

Print uses Electron's visible operating-system print dialog. Brightdesk does not silently create queues, install drivers, pair printers or upload document contents.


The renderer exposes a customer-facing **Find network printers** panel and a configured-printer list. Opening the panel does not begin a search; the user explicitly chooses **Search local network**. Results use safe display names and protocol labels. On Windows, eligible WSD results offer a separate user-approved **Pair** action; other discovered devices direct the user to operating-system printer settings. A discovered device is not yet a usable print queue. Brightdesk refreshes the operating-system queue list and only submits print jobs to queues the operating system exposes. The configured-printer panel can show normalized colour, duplex, paper-size, resolution and copy capabilities; unknown values remain unknown. The visible operating-system print dialog remains responsible for final printer choice and options. Successful submission means the operating system accepted the job; it does not prove that a physical page was printed.

- macOS builds a universal Bonjour/IPP discovery helper for Apple Silicon and Intel.
- Windows builds the IPP/WSD discovery helper through Visual Studio C++ Build Tools and the Windows SDK.
- Linux uses configured queues through Electron and the host CUPS `ippfind` utility for network discovery.

The native build script runs after the Rust Node-API module build. Installer configuration unpacks the printing helper executables alongside the Rust module, outside ASAR. A discovered printer is not necessarily an available queue. Submission acceptance does not prove that a physical page was printed.

Virtual-printer tests cover adapter behaviour without attached hardware. They do not replace platform-native builds or physical-printer tests.

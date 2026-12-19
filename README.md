# Folio

Folio helps galleries turn spoken consignment updates into a reviewed queue of payout tasks. Each task has an assignee, a due date, and a link back to its memo. The gallery handles payments separately.

## Run locally

Use Node.js 24 and npm. From the project directory, run:

```sh
npm ci
npm run dev
```

Open the URL Vite prints, usually [http://localhost:5173](http://localhost:5173). No API key or database server is required.

## Try the workflow

1. Open **Memo inbox** and play one of the ten fictional sample memos. To start fresh, open the gallery menu and choose **Remove sample memos**.
2. Choose **Record memo** or **Upload audio**. For example, say “Sophie, please send the payout by Friday.” For uploads, type or paste the transcript.
3. Check the suggested task, assignee, and date against the recording. Select **Approve task** to add it to **Work queue**.
4. Mark tasks done or export the queue as CSV.

The **Pilot tracker** records responses and objections from three gallery teams for the $19 pilot. See the [pilot guide](VA-02597-pilot.md) for the invitation and review process.

## Storage and speech recognition

Folio saves recordings, transcripts, tasks, and pilot notes in IndexedDB for the current browser profile and site address. Data does not sync between devices. Clearing site data removes it. CSV exports contain task details, not audio or pilot notes.

Recording requires microphone permission and HTTPS or localhost. Live English transcription depends on browser support and may send audio to the browser provider. If transcription is unavailable, enter the transcript manually.

## Development

Folio uses vanilla JavaScript and Vite. `main.js` manages the interface, audio, and local storage. `draft.js` suggests tasks and owners using text patterns and parses dates with `chrono-node`. `samples.json` and `public/` supply the demo content.

Run `npm run build` to generate `dist/`, then `npm run preview` to inspect the production build locally. Before submitting changes, check memo playback, task approval, and persistence after a reload.

## License

Folio's code and documentation use the [MIT License](LICENSE). Third-party dependencies retain their own licenses. The sample artwork reproductions from Wikimedia Commons and synthesized voice recordings are separate from the code license.

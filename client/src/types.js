/**
 * @fileoverview Shared JSDoc typedefs for NoticeDecoder React components, hooks, and utilities.
 */

/** @typedef {import("../../shared/noticeSchema.js").NoticeDecodeResponse} NoticeDecodeResponse */
/** @typedef {import("../../shared/noticeSchema.js").NoticeLanguage} NoticeLanguage */
/** @typedef {import("../../shared/noticeSchema.js").SampleNoticeItem} SampleNoticeItem */
/** @typedef {import("../../shared/noticeSchema.js").ActionStep} ActionStep */
/** @typedef {import("../../shared/noticeSchema.js").RequiredDocument} RequiredDocument */
/** @typedef {import("../../shared/noticeSchema.js").ScamReporting} ScamReporting */
/** @typedef {import("../../shared/noticeSchema.js").QAItem} QAItem */
/** @typedef {typeof import("./translations/en.js").en & { listenAgain?: string }} TranslationDict */

/**
 * @typedef {'upload' | 'paste' | 'camera'} InputMode
 */

/**
 * @typedef {Object} DocumentBounds
 * @property {number} x
 * @property {number} y
 * @property {number} width
 * @property {number} height
 * @property {number} [aspectRatio]
 */

/**
 * @typedef {Object} NoticeInputController
 * @property {InputMode} mode
 * @property {File | null} file
 * @property {string} text
 * @property {string | null} previewUrl
 * @property {string | null} error
 * @property {boolean} hasInput
 * @property {boolean} isReadingFile
 * @property {(newFile: File | null | undefined) => boolean} setUploadFile
 * @property {(rawFile: File | null | undefined) => Promise<boolean>} materializeAndSetFile
 * @property {(photoFile: File | null | undefined) => void} setCameraPhoto
 * @property {(mode: InputMode) => void} setMode
 * @property {() => void} removeFile
 * @property {(text: string) => void} setText
 * @property {(sampleText?: string) => void} selectSample
 * @property {(el: HTMLInputElement | null) => void} registerFileInput
 * @property {(el: HTMLInputElement | null) => void} unregisterFileInput
 * @property {(fn: (() => void) | null) => void} registerCameraStop
 * @property {() => { signal: AbortSignal, requestId: number, isCurrent: () => boolean }} createRequest
 * @property {() => void} clearCapture
 * @property {(msg: string | null) => void} setError
 * @property {() => void} resetInput
 * @property {() => void} abortInFlight
 * @property {() => void} cancelAudio
 */

export {};

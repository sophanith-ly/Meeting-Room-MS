// Wording for meeting attachments (issue #7), from design/canvas/build/meeting.py ("files"). Avoid "@" in messages (vue-i18n syntax).
export const flKm = {
  h: 'ឯកសារ', upload: 'ផ្ទុកឯកសារ', uploading: 'កំពុងផ្ទុក…', newVer: 'ផ្ទុកកំណែថ្មី',
  note: 'PDF Word Excel PowerPoint JPG PNG មិនលើស ២០ MB។ មានតែអ្នកបញ្ចូលទេដែលអាចលុប។ ឯកសារចាក់សោពេលកំណត់ហេតុអនុម័ត។ ផ្ទុកថ្មីរក្សាកំណែចាស់។',
  secret: 'សម្ងាត់ (មើលក្នុងប្រព័ន្ធប៉ុណ្ណោះ)', secretHint: 'ឯកសារសម្ងាត់ត្រូវជា PDF ឬរូបភាព ព្រោះវាបង្ហាញក្នុងប្រព័ន្ធជាមួយ Watermark។',
  secretMeeting: 'កិច្ចប្រជុំនេះសម្ងាត់ ដូច្នេះឯកសារទាំងអស់មើលបានក្នុងប្រព័ន្ធប៉ុណ្ណោះ។',
  item: 'ចំណុចរបៀបវារៈ', itemNone: 'កិច្ចប្រជុំទាំងមូល', pick: 'ជ្រើសឯកសារ',
  viewOnly: 'សម្ងាត់ · មើលបានតែប៉ុណ្ណោះ · Watermark', view: 'មើល', download: 'ទាញយក', del: 'លុប', delYes: 'ពិតជាលុប?',
  versions: 'កំណែ', ver: 'v{n}', meta: '{size} · {name} · {when}', locked: 'កំណត់ហេតុបានអនុម័ត ឯកសារត្រូវបានចាក់សោ។',
  none: 'មិនទាន់មានឯកសារទេ។', secretFile: 'ឯកសារសម្ងាត់', added: 'បានផ្ទុក «{name}»', deleted: 'បានលុប «{name}»', close: 'បិទ', loading: 'កំពុងបើក…',
  pageOf: 'ទំព័រ {n} នៃ {total}', docsH: 'ឯកសារកិច្ចប្រជុំ', docsSub: 'ឯកសារពីកិច្ចប្រជុំដែលអ្នកត្រូវបានអញ្ជើញ', docsNone: 'មិនទាន់មានឯកសារក្នុងកិច្ចប្រជុំរបស់អ្នកទេ។',
  err: {
    'type-bad': 'ប្រភេទឯកសារមិនត្រូវ។ ប្រើ PDF Word Excel PowerPoint JPG ឬ PNG។', 'too-big': 'ឯកសារធំជាង ២០ MB', 'secret-not-viewable': 'ឯកសារសម្ងាត់ត្រូវជា PDF ឬរូបភាព',
    'files-locked': 'កំណត់ហេតុបានអនុម័ត ឯកសារត្រូវបានចាក់សោ', 'not-uploader': 'មានតែអ្នកបញ្ចូលទេដែលអាចលុប', 'not-yours': 'មានតែអ្នកបញ្ចូល ឬអ្នករៀបចំទេ ដែលអាចផ្ទុកកំណែថ្មី',
    'not-invited': 'អ្នកមិនមែនជាអ្នកចូលរួមកិច្ចប្រជុំនេះទេ', 'type-changed': 'កំណែថ្មីត្រូវជាប្រភេទដដែល', 'upload-failed': 'ផ្ទុកមិនបាន។ សូមព្យាយាមម្តងទៀត។', generic: 'មានបញ្ហា។ សូមព្យាយាមម្តងទៀត។',
  },
}

export const flEn: typeof flKm = {
  h: 'Files', upload: 'Upload file', uploading: 'Uploading…', newVer: 'Upload new version',
  note: 'PDF, Word, Excel, PowerPoint, JPG, PNG up to 20 MB. Only the uploader can delete. Files lock when the minutes are approved; a new upload keeps the old version.',
  secret: 'Confidential (view in the app only)', secretHint: 'Confidential files must be a PDF or a picture: they are shown in the app with a watermark.',
  secretMeeting: 'This meeting is confidential, so every file can only be viewed in the app.',
  item: 'Agenda item', itemNone: 'Whole meeting', pick: 'Choose a file',
  viewOnly: 'Confidential · view only · watermark', view: 'View', download: 'Download', del: 'Delete', delYes: 'Really delete?',
  versions: 'Versions', ver: 'v{n}', meta: '{size} · {name} · {when}', locked: 'The minutes are approved; files are locked.',
  none: 'No files yet.', secretFile: 'a confidential file', added: 'Uploaded "{name}"', deleted: 'Deleted "{name}"', close: 'Close', loading: 'Opening…',
  pageOf: 'Page {n} of {total}', docsH: 'Meeting files', docsSub: 'Files from meetings you are invited to', docsNone: 'No files in your meetings yet.',
  err: {
    'type-bad': 'Wrong file type. Use PDF, Word, Excel, PowerPoint, JPG or PNG.', 'too-big': 'The file is larger than 20 MB', 'secret-not-viewable': 'A confidential file must be a PDF or a picture',
    'files-locked': 'The minutes are approved; files are locked', 'not-uploader': 'Only the uploader can delete', 'not-yours': 'Only the uploader or an organiser can upload a new version',
    'not-invited': 'You are not on this meeting', 'type-changed': 'A new version must be the same type', 'upload-failed': 'Upload failed. Please try again.', generic: 'Something went wrong. Please try again.',
  },
}

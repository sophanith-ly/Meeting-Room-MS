import { initializeApp } from 'firebase-admin/app'
import { setGlobalOptions } from 'firebase-functions/v2'
import { onRequest } from 'firebase-functions/v2/https'

initializeApp()
// New projects get a small Cloud Run CPU quota per region; 1 vCPU per function (the v2 default) runs out of it
// with ~46 functions. A fractional CPU and a cap on instances are plenty for NIS traffic.
setGlobalOptions({ region: 'asia-southeast1', cpu: 'gcf_gen1', maxInstances: 5 })

export { requestCode, verifyCode } from './auth'
export { telegramWebhook } from './bot'
export { importStaff } from './staffImport'
export { syncActingClaims, syncUserClaims } from './claimsSync'
export { cancelBooking, decideBooking, decideTake, markPrep, roomBlockNotice, saveBooking } from './bookingApi'
export { offboardStaff } from './leavers'
export { remindInvitees, replyInvite, saveMeeting, sendAgenda, syncInvites } from './meetingApi'

export const health = onRequest((_req, res) => {
  res.json({ ok: true, service: 'nis-meetings' })
})
export { checkAttendance } from './attendanceApi'
export { saveLetter, sendLetter, signLetter } from './letterApi'
export { resendSecurity, securityDaily } from './securityApi'
export { deleteEntry, purgeEntries, restoreEntry, saveEntry } from './entryApi'
export { reportIssue, updateIssue } from './issueApi'
export { deleteTask, saveTask, setTaskDone, taskReminders } from './taskApi'
export { attachFile, deleteFile, viewFile } from './fileApi'
export { reviewMinutes, saveMinutes, shareMinutes, submitMinutes } from './minutesApi'
export { eveningDigest, meetingReminders, morningDigest, notifyTelegram } from './telegramApi'
export { tellApprovers } from './telegramApi'
export { sendFeedback } from './feedbackApi'
export { dropPushToken, notifyPush, savePushToken } from './pushApi'
export { deleteCardSet, saveCardSet } from './cardSetApi'
export { setMyPrefs, signOutEverywhere } from './meApi'
export { createStaff, syncStaffPhotos, updateStaff } from './staffEdit'
export { fillStructure, removeDept, saveDept } from './structureApi'

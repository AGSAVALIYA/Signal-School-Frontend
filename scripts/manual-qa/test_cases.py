# Builds manual-qa/Signal-School-Test-Cases.xlsx (needs: pip install openpyxl).
#   python3 scripts/manual-qa/test_cases.py
# The children and logins named here come from the API's QA seed (`npm run db:seed:qa`, scripts/demo/qa.js there):
# change both together.
from pathlib import Path

from openpyxl import Workbook
from openpyxl.formatting.rule import FormulaRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

OUT = Path(__file__).resolve().parents[2] / 'manual-qa' / 'Signal-School-Test-Cases.xlsx'

RED = 'C8102E'
BLUE = '0B4A8F'
STATUSES = ['Not run', 'Pass', 'Fail', 'Blocked', 'Skipped']

# Logins (all from the QA data).
LOGINS = [
    ('Teacher', 'Sunita Patil', 'sunita@demo.test', '9820000004', 'password123', 'Class teacher of Std 1 A. Std 1 A attendance is not taken today.'),
    ('Teacher', 'Rahul Verma', 'rahul@demo.test', '9820000005', 'password123', 'Class teacher of Std 5 A; teaches Maths and English in Std 5, 6, 7.'),
    ('Teacher', 'Kavita Jadhav', 'kavita@demo.test', '9820000006', 'password123', 'Class teacher of Std 2 A and Std 3 A. Std 3 A attendance is not taken today, and was forgotten on one day of the last week.'),
    ('New teacher', 'Neha Joshi', 'newteacher@demo.test', '9820000011', 'Welcome@123 (temporary)', 'Logs in for the first time: must choose a new password. No class yet.'),
    ('Inactive teacher', 'Deepak Rane', 'inactive@demo.test', '9820000012', 'password123', 'Made inactive: must NOT be able to log in.'),
    ('Office clerk', 'Ganesh Pawar', 'clerk@demo.test', '9820000003', 'password123', 'Admits children, imports, health, leaving certificates. Cannot take attendance.'),
    ('Principal', 'Anita Deshmukh', 'principal@demo.test', '9820000002', 'password123', 'Runs Signal Shala, Thane: everything in that school.'),
    ('Trust owner', 'Meera Kulkarni', 'owner@demo.test', '9820000001', 'password123', 'Sees both schools (Thane and Nerul). Can add schools.'),
    ('Teacher (2nd school)', 'Imran Shaikh', 'imran@demo.test', '9820000010', 'password123', 'Teacher at Signal Shala, Nerul (that school is orange).'),
]

# Fixed children for testing (Signal Shala, Thane, current year).
CHILDREN = [
    ('Riya Kale', 'Std 1 A', 'Girl, has a photo. Parent Sunil Kale, 9123400001. Was in Balwadi A last year.', 'Search, profile, attendance, diary, health, past years'),
    ('Aryan Mhatre', 'Std 1 A', 'Boy, NO photo. Parent Kavita Mhatre, 9123400002.', 'Adding a photo'),
    ('Ishaan Jagtap', 'Std 2 A', 'Boy. His birthday is TODAY.', 'Birthday line on the principal\'s Today page'),
    ('Swati Gholap', 'Std 2 A', 'Girl. Last health check-up: "needs a doctor again" (eyes).', 'Health follow-up'),
    ('Nikhil Sonawane', 'Std 3 A', 'Boy, studying.', 'Mark as left school + leaving certificate'),
    ('Kiran Thakur', 'Std 4 A', 'Girl. Absent the last 5 school days, low attendance.', 'Principal\'s Today page: "Absent several days in a row" and "Children who often miss school"'),
    ('Lata Bhalerao', 'Std 2 A (last year)', 'Girl. Left school last year (family moved away).', '"Search all years" and Re-admit'),
]

FILES = [
    ('child-photo-girl.jpg', 'A drawn photo of a girl', 'Add / change a child\'s photo'),
    ('child-photo-boy.jpg', 'A drawn photo of a boy', 'Add a photo for Aryan Mhatre'),
    ('teacher-photo.jpg', 'A drawn photo of a woman', 'Your own photo on the "Me" page'),
    ('school-logo.png', 'A sample school logo', 'School settings: Upload school logo'),
    ('photo-big-9MB.png', 'A very large picture', 'Is accepted: the phone makes it smaller before it is sent'),
    ('not-a-photo.pdf', 'A PDF, not a picture or sheet', 'Must be refused: "This file type is not allowed"'),
    ('students-import-5-good.xlsx', '5 correct children', 'Import: all 5 rows ready'),
    ('students-import-with-errors.xlsx', '5 rows: 1 correct, 4 with mistakes', 'Import: 1 ready, 4 show problems'),
    ('students-import-3-rows.csv', '3 correct children (CSV file)', 'Import from a CSV file'),
]

# (area, login, device, where, steps, test data, expected, priority)
P = 'Phone'
C = 'Computer'
B = 'Phone + Computer'
CASES = [
    # ---- Login
    ('Login', '—', P, 'Open the app link', 'Open the link for the first time. Tap "मराठी", then "हिंदी", then "ગુજરાતી", then "English".', '', 'The login screen changes language each time you tap. The logos of Signal Shala and Samarth Bharat Vyaspeeth stand on top, in Marathi with Marathi letters. The Log in box is visible without zooming.', 'High'),
    ('Login', 'Teacher (email)', P, 'Login screen', 'Type the email and password, tap "Log in".', 'sunita@demo.test / password123', 'Opens the "Today" page with "Namaste, Sunita".', 'High'),
    ('Login', 'Teacher (mobile)', P, 'Login screen', 'Log out. Log in with the mobile number instead of email.', '9820000004 / password123', 'Opens the "Today" page with "Namaste, Sunita".', 'High'),
    ('Login', 'Teacher', P, 'Login screen', 'Type a wrong password and tap "Log in".', 'sunita@demo.test / wrong123', 'Red message "Wrong mobile number/email or password". You stay on the login screen.', 'High'),
    ('Login', '—', P, 'Login screen', 'Leave both boxes empty and tap "Log in".', '', 'You are not logged in. The empty boxes are marked as needed.', 'Medium'),
    ('Login', '—', P, 'Login screen', 'Type a password. Tap the eye icon, then tap it again.', 'any', 'The password shows as letters, then hides again as dots.', 'Low'),
    ('Login', 'Inactive teacher', P, 'Login screen', 'Log in with the inactive account.', 'inactive@demo.test / password123', 'Message "This account is inactive. Contact the school office." Not logged in.', 'High'),
    ('Login', 'New teacher', P, 'Login → Welcome page', 'Log in with the temporary password. On "Welcome, Neha Joshi" leave the box "New password" empty and tap "Save and start".', 'newteacher@demo.test / Welcome@123', 'There is one box only, and what you type in it can be read. The empty box is marked as needed; the app does not go on.', 'High'),
    ('Login', 'New teacher', P, 'Welcome page', 'Now type a short new password and tap "Save and start".', 'new: abc12', 'Message "At least 8 characters". Password is not changed.', 'Medium'),
    ('Login', 'New teacher', P, 'Welcome page', 'Type a good password and tap "Save and start".', 'new: NehaQa@2026', '"Password changed". The Today page opens and says "No class is assigned to you yet". Log out and log in with NehaQa@2026: works.', 'High'),
    ('Login', 'Teacher', P, 'Me → Log out', 'Tap your picture at the top right, then "Log out" → confirm "Log out". Then press the phone\'s Back button.', '', 'The login screen opens. Back does not show the app pages again.', 'High'),
    ('Login', 'Teacher', P, 'Any page', 'Log in, close the browser tab completely, open the app link again.', '', 'You are still logged in (no need to type the password again).', 'Medium'),
    ('Login', 'Teacher', C, 'Login screen', 'Type a wrong password 10 times for Pooja (pooja@demo.test). Then type the right password.', 'pooja@demo.test / wrong… then password123', 'After 10 wrong tries: "Too many wrong attempts. Try again after 15 minutes." The right password also waits 15 minutes.', 'Low'),
    # ---- Teacher: today and attendance
    ('Teacher – Today', 'Teacher', P, 'Today', 'Log in as Sunita. Look at the Today page.', 'sunita@demo.test', 'A large card: today\'s date, "Namaste, Sunita", "Std 1 A: attendance is not taken yet." and the button "Take attendance". Below it the card of the class, two tiles, "Children in Std 1 A" and "Class diary", then "Topics taught": one line per subject, filled as far as it is taught.', 'High'),
    ('Teacher – Today', 'Teacher', P, 'Bottom bar', 'Tap each item of the bottom bar: Today, Attendance, Students, Syllabus, Marks. Then tap your picture at the top right.', '', 'Each opens its page; your picture opens "Me". The bar stays at the bottom and never hides buttons.', 'High'),
    ('Teacher – Attendance', 'Teacher', P, 'Today → Take attendance', 'Tap "Take attendance" on Std 1 A.', '', 'List of all Std 1 A children with roll numbers. Everyone starts on P (green). The line above the list counts them: all Present, 0 Absent, 0 Leave. The first three times a short help note is shown; later it is behind the "?".', 'High'),
    ('Teacher – Attendance', 'Teacher', P, 'Take attendance', 'Tap "A" for Aryan Mhatre and "L" for Riya Kale.', 'Aryan Mhatre, Riya Kale', 'Aryan\'s row turns red (A), Riya\'s turns orange (L). The letter bounces a little under your finger. The counts change at once (1 Leave, 1 Absent), the line under them gets an orange and a red part, and both stay in sight when you scroll.', 'High'),
    ('Teacher – Attendance', 'Teacher (Kavita)', P, 'Attendance → Std 2 A', 'Log in as Kavita and open Std 2 A (a class with more than 20 children). Tap "A" for one child. Type a name in "Find a child in this class". Then clear it. Do not save.', 'kavita@demo.test / password123; Ishaan', 'Only Ishaan Jagtap is listed. After clearing, all children are back with your mark kept. (Small classes like Std 1 A have no search box.)', 'Medium'),
    ('Teacher – Attendance', 'Teacher', P, 'Take attendance', 'Tap "Save attendance".', '', 'The blue button turns green with a tick: "Attendance saved: … present, 1 absent". On Today the card of Std 1 A is now green with a tick and says "… of … came" with a green, orange and red bar and "Saved at (time)".', 'High'),
    ('Teacher – Attendance', 'Teacher', P, 'Today → "… of … came"', 'Tap the green card to open it again. Change Aryan to P. Do not save yet.', '', 'A note says "You changed some marks. Press Save attendance to keep them." After "Save attendance" the new counts are saved.', 'High'),
    ('Teacher – Attendance', 'Teacher', P, 'Take attendance', 'Mark 2 children A. Scroll to the end of the list and tap "Mark everyone present".', '', 'Everyone is back on P. The counts show 0 Absent.', 'Medium'),
    ('Teacher – Attendance', 'Teacher', P, 'Take attendance → date button (top right)', 'Tap the date. In the calendar tap the last green day before today.', 'the last school day', 'The calendar "Std 1 A: which day?" shows on every green day how many came; holidays are grey. After the tap the date button turns yellow-brown, because it is not today. That day\'s saved attendance of Std 1 A is shown and can be changed and saved.', 'Medium'),
    ('Teacher – Attendance', 'Teacher', P, 'Take attendance → date button (top right)', 'Tap the date and choose a green day more than a week ago (the arrow goes to the month before).', 'a school day about 10 days ago', 'Warning "This date is too old to change. Ask the principal." The buttons cannot be changed and there is no Save button.', 'High'),
    ('Teacher – Attendance', 'Teacher', P, 'Take attendance → date button (top right)', 'Tap the date and try to choose tomorrow.', 'tomorrow', 'Days after today are pale and cannot be tapped. The arrow does not go to next month.', 'Medium'),
    ('Teacher – Attendance', 'Teacher', P, 'Take attendance (no internet)', 'Turn ON Airplane mode. Change one mark and tap "Save attendance". Then turn Airplane mode OFF and wait 1 minute.', '', 'With no internet: the button says "Saved on this phone" and a note "No internet. Attendance is saved on this phone and will be sent automatically…". After internet returns, the waiting message goes away and the change is saved (check it on a computer).', 'High'),
    ('Teacher – Attendance', 'Teacher', P, 'Today → forgotten day', 'Log in as Kavita. On Today tap the amber line "Attendance was not taken on 1 day". (More than 1 day, because testing took longer? Then the calendar opens first: choose the oldest amber day.) Look at the calendar (tap the date), close it, then take the attendance of that day and save.', 'kavita@demo.test / password123', 'The sheet of Std 3 A opens with the forgotten day. In the calendar that day is amber with "!". After saving, the line on Today is gone and the day is green.', 'High'),
    ('Teacher – Diary', 'Teacher', P, 'Take attendance → Class diary', 'Open Std 1 A attendance. Mark Aryan Mhatre "A" and tap "Save attendance". Next to "Saved at…" tap "Class diary". Write a note and save.', 'Today we learned numbers 1 to 20.', 'The diary form opens with the same date as the attendance. After Save: "Diary saved".', 'High'),
    ('Teacher – Diary', 'Teacher', P, 'Students → Riya Kale / Aryan Mhatre → Diary', 'Open Riya Kale, then the "Diary" tab. Then do the same for Aryan Mhatre.', '', 'Riya (not absent): the class note shows with today\'s date, "Whole class" and "by Sunita Patil". Aryan (absent today): the class note is NOT shown.', 'High'),
    ('Teacher – Diary', 'Teacher', P, 'Today → Class diary', 'Tap "Class diary" under Std 1 A. Today\'s note is already there. Add a line and save.', 'We sang a poem.', '"Diary saved". There is one class note for the day: Riya Kale\'s "Diary" tab shows it once, with both lines.', 'Medium'),
    ('Teacher – Students', 'Teacher', P, 'Today → Children in Std 1 A', 'Tap "Children in Std 1 A". Go back and open Students from the bottom bar.', '', 'Both show the Std 1 A list with photos (or initials) and roll numbers; when attendance is taken, also today\'s mark. Under Class you can choose "All classes".', 'Medium'),
    ('Teacher – Students', 'Teacher', P, 'Students → search', 'Type in the search box.', 'Riya', 'Riya Kale appears.', 'High'),
    ('Teacher – Students', 'Teacher', P, 'Students → search', 'Choose Class "All classes". Search by the parent\'s mobile number.', '9123400004', 'Kiran Thakur appears.', 'Medium'),
    ('Teacher – Student profile', 'Teacher', P, 'Students → Riya Kale', 'Open Riya Kale.', '', 'Photo, name, "Std 1 A, roll no. …", and the tabs Studies, Diary, Health, Details, Past years. Under Studies: the calendar of this month ("Came … of … days"; green, orange, red) and "School year …" with the attendance, a table of marks (one line per subject, one column per term) and "Open report card".', 'High'),
    ('Teacher – Student profile', 'Teacher', P, 'Riya Kale → calendar', 'Tap a green day, then a red or orange one. Go to the month before with the arrow.', '', 'Below the calendar the day is explained in words, with "Open this day\'s attendance". The month before shows its own days and number.', 'Medium'),
    ('Teacher – Student profile', 'Teacher', P, 'Riya Kale → Past years', 'Open the "Past years" tab.', '', 'Shows last year: Balwadi A, "Moved to next class", with that year\'s attendance.', 'Medium'),
    ('Teacher – Student profile', 'Teacher', P, 'Riya Kale → Diary', 'Add a note about the child and save.', 'Riya read a full story today.', 'Note appears at the top with today\'s date and "by Sunita Patil".', 'Medium'),
    ('Teacher – Student profile', 'Teacher', P, 'Riya Kale → Details', 'Open the "Details" tab.', '', 'The family (Father: Sunil Kale, number 9123400001) and the child (GR number, date of birth and age). There is no button to call or to send a message anywhere in the app.', 'Medium'),
    ('Teacher – Student profile', 'Teacher', P, 'Aryan Mhatre → camera icon', 'Open Aryan Mhatre (no photo). Tap the camera icon on the picture, choose the photo file.', 'test-files/child-photo-boy.jpg', 'The photo shows on the profile and in the class list.', 'High'),
    ('Teacher – Student profile', 'Teacher', P, 'Aryan Mhatre → camera icon', 'Choose a very large picture, then a file that is no picture.', 'photo-big-9MB.png, then not-a-photo.pdf', 'Big picture: "Saved" within some seconds. PDF: "This file type is not allowed" (or it cannot be picked), and the photo stays.', 'Medium'),
    ('Teacher – Student profile', 'Teacher', P, 'Riya Kale → pencil', 'Tap the pencil beside the name: the tab "Details" opens. Change the address there, tap "Save student".', 'New address: Kopri, Thane', '"Saved". Details tab shows the new address.', 'Medium'),
    ('Teacher – Student profile', 'Teacher', P, 'Riya Kale → Health', 'Add a health check-up: today\'s date, height and weight. Save.', 'Height 112, Weight 19', 'The check-up shows in the list with "Height: 112 cm", "Weight: 19 kg".', 'Medium'),
    ('Teacher – Student profile', 'Teacher', P, 'Riya Kale → Health', 'Add a health check-up with "Add photo or PDF": take a photo of a paper and choose a PDF. Save. Tap the photo, then the PDF. Delete the PDF.', 'test-files/not-a-photo.pdf', 'Both stand in the check-up and open. The text on the photo can be read. After deleting, only the photo is left.', 'High'),
    ('Teacher – Students', 'Teacher', P, 'Students → Add student', 'Tap "Add student". Fill name, class, gender. Tap "Save student".', 'QA Child One, Std 1 A, Girl', 'Message "QA Child One added with register number SS-…". The child is in the Std 1 A list.', 'High'),
    ('Teacher – Students', 'Teacher', P, 'Students → Add student', 'Add a child with the same name and parent mobile as an existing child.', 'Riya Kale, Std 1 A, mobile 9123400001', 'Question "Is this child already in the school records?" shows Riya Kale. Tap her name, look, go back and tap "Add student" again: what you typed is still there. Tap Cancel and "Leave without saving": nothing is added.', 'High'),
    ('Teacher – Syllabus', 'Teacher', P, 'Syllabus', 'At the top is the year, one box per month, with this month chosen. Tap an open topic below. Then tap the same topic again.', 'Std 1 A, Maths', 'Only your own subjects are listed. The topic gets a green tick at once and says "Taught on (today) by Sunita Patil"; the number in the box of this month grows by one. After the second tap everything is as before.', 'High'),
    ('Teacher – Syllabus', 'Teacher', P, 'Syllabus → another month', 'Tap the box of an orange month, then tap the field "Class" and choose a class you do not teach.', 'Any orange month; Std 5 A', 'The topics of that month appear, the open ones without a tick. In the class you do not teach the topics can be read but not tapped, and a note says why.', 'Medium'),
    ('Teacher – Books', 'Teacher', P, 'Syllabus → the small book beside a topic', 'Tap the small book beside "Numbers up to 100". Pull the page over with your finger from the right edge, then tap at the left edge. Then tap Back.', 'Std 1 A, Maths', 'The book opens at the page about this topic. The page follows your finger and turns; the tap turns it back. Back leads to the syllabus again.', 'High'),
    ('Teacher – Books', 'Teacher', P, 'A book', 'Tap the page number, type 7 and confirm. Tap twice on the page, then pull two fingers apart, move the page, and tap twice again. Tap once in the middle.', 'Fun with Numbers', 'Page 7 opens. The page gets larger where you tapped and can be moved; then it fits the screen again. The tap in the middle hides the buttons, another one shows them.', 'Medium'),
    ('Teacher – Books', 'Teacher', P, 'Books → Make available offline', 'Tap "Make available offline" at a book and wait. Turn on flight mode, open the book and go to its last page. Turn flight mode off.', '', 'The button turns green: "Available offline". All pages open without internet.', 'High'),
    ('Teacher – Marks', 'Teacher', P, 'Marks', 'Choose Class Std 1 A, Subject Maths, Term Semester 1. In "Maximum marks for everyone" type 50 and tap "Fill in". Enter marks for 3 children. For one child tap "Add a remark" and write something. Save.', 'Marks: 45, 30, 12', 'The button turns green: "Saved". Reopen Marks: the numbers and the remark are still there.', 'High'),
    ('Teacher – Marks', 'Teacher', P, 'Marks', 'Enter marks higher than "Out of".', '60 out of 50', 'Message "More than maximum marks". Not saved.', 'Medium'),
    ('Teacher – Marks', 'Teacher', P, 'Riya Kale → Open report card', 'Tap "Open report card", choose "Semester 1", then "Print / Save PDF".', '', 'Shows school name, child details, marks, attendance line and signature lines (Class teacher, Principal, Parent). The print / save as PDF screen opens.', 'Medium'),
    ('Teacher – Old year', 'Teacher', P, 'Riya Kale → Past years', 'Tap "Open this year" on 2025-26. Open Attendance and a child. Then tap "Back to 2026-27".', '', 'Coloured line "You are looking at 2025-26. Old years can be seen but not changed." Nothing can be saved in the old year. "Back to …" returns to the current year.', 'Medium'),
    ('Teacher – Results', 'Teacher', P, 'Marks → Results', 'Tap "Results". Look at the class. Tap the orange subject "Maths", enter marks out of 50 for everybody and save. Go back to "Results".', '', 'Before: "Marks are still missing: Maths" in orange. After saving the orange line is gone, and every child has a total out of 250 and a percent.', 'High'),
    ('Teacher – Results', 'Teacher', B, 'Marks → Results → All report cards', 'Tap "All report cards", then "Print / Save PDF". Change the term to "Whole year".', '', 'One page for each child with name, subjects, total, attendance and places for three signatures. The number of pages is the number of children.', 'High'),
    ('Principal – School report card', 'Principal', B, 'Marks → Report card → Balwadi A', 'Choose वार्षिक and tap the last child. Tap क for the first line, then "अ – उत्तम" under "Fill the … empty lines". Tap "Save and next child", or "Save".', '', 'The first line stays क, all others are अ. In the list the child has "54 of 54".', 'High'),
    ('Principal – School report card', 'Principal', B, 'Marks → Report card → All report cards', 'Tap "All report cards", then "Print / Save PDF" with A4 and no margins.', '', 'Six pages for each child in the design of the school (गुणपत्रिका), with name, photo, attendance by month, weight, height and the grades inside their boxes.', 'High'),
    ('Teacher – Students', 'Teacher', P, 'Students → Std 1 A → Give roll numbers', 'Scroll to the end of the list and tap "Give roll numbers". Choose "Everybody anew, girls first". Then once more "Everybody anew, A to Z".', '', 'The numbers in the list change each time and start at 1. No number is there twice.', 'Medium'),
    ('Teacher – Me', 'Teacher', P, 'Your picture (top right) → Me → Language', 'Choose हिंदी. Open Today, Attendance, Students. Then choose English again.', '', 'The whole app (menus, buttons, messages) is in Hindi, then back to English. Note any word still in English.', 'High'),
    ('Teacher – Me', 'Teacher', P, 'Your picture (top right) → Me → Text size', 'Choose the biggest "Aa". Open Today and Take attendance. Then choose Normal again.', '', 'Text gets bigger everywhere. Nothing overlaps or is cut, no sideways scrolling. Back to normal after.', 'Medium'),
    ('Teacher – Me', 'Teacher', P, 'Your picture (top right) → Me → photo', 'Tap the camera on your own picture and choose a photo.', 'test-files/teacher-photo.jpg', 'Your photo shows on the Me page.', 'Low'),
    ('Teacher – Access', 'Teacher', P, 'Menus', 'Look at the menus. Then type /staff at the end of the app address and open it.', '', 'No "Teachers & staff", "School settings", "Academic years" or "Activity log" for a teacher. Opening /staff goes back to the Today page.', 'High'),
    ('Teacher – Subject teacher', 'Teacher (Rahul)', P, 'Today', 'Log in as Rahul.', 'rahul@demo.test', 'No button for attendance: the card of Std 5 A is green with a tick and says "… of … came" with its bar. "Topics taught" lists Maths and English for Std 5 A, 6 A, 7 A.', 'Medium'),
    # ---- Office clerk
    ('Office clerk', 'Office clerk', C, 'Menu', 'Log in as the clerk.', 'clerk@demo.test', 'Opens "Today". Menu has Today, Attendance, Students, Syllabus, Health follow-ups, Me. No Marks and no school setup pages.', 'High'),
    ('Office clerk', 'Office clerk', C, 'Attendance → Std 1 A', 'Open Attendance, then a class.', '', 'The class list is shown with a note "You can see this attendance, but only teachers and the principal can change it." No Save button.', 'High'),
    ('Office clerk', 'Office clerk', C, 'Students → Add student', 'Add a child with all details: open "More details (parents, address, documents)" and fill them. Leave "Register number (GR)" empty.', 'QA Child Two, Std 2 A, Boy, DOB 10/05/2019, parent Sunita Rane (Mother) 9876501234, address Kalwa', 'Saved with the next register number (SS-…). The "Details" tab of the child shows everything, with "Mother" before the parent\'s name.', 'High'),
    ('Office clerk', 'Office clerk', C, 'Students → Add student', 'Tick "Date of birth not known" and fill approximate age.', 'QA Child Three, Std 3 A, age 8', 'Saved. The profile shows the age as approximate.', 'Medium'),
    ('Office clerk', 'Office clerk', C, 'Students → Add student', 'Type a wrong mobile number.', '12345', 'Message "Enter a valid mobile number". Not saved until fixed.', 'Medium'),
    ('Office clerk – Import', 'Office clerk', C, 'Students → Import from Excel', 'Tap "Download template" and open the file.', '', 'An Excel file downloads with columns name*, class*, gender, date_of_birth … and a Help sheet listing the classes.', 'Medium'),
    ('Office clerk – Import', 'Office clerk', C, 'Students → Import from Excel', 'Choose the good file. Check the rows. Tap "Import 5 students".', 'test-files/students-import-5-good.xlsx', '"All 5 rows are ready." After import: "5 students imported" and a button "See the students". Asha Lokhande and Rohan Dhotre are now in Std 1 A.', 'High'),
    ('Office clerk – Import', 'Office clerk', C, 'Students → Import from Excel', 'Choose the file with mistakes.', 'test-files/students-import-with-errors.xlsx', '"1 of 5 rows are ready". Problems in red: Ajay Borse "Class: Class not found", row 4 "Full name: Required", Tara Jogdand "Date of birth: Wrong date (use DD/MM/YYYY)", Vikas Ingle "Parent mobile number: Please check this". "Import 1 student" adds only Meghna Salve.', 'High'),
    ('Office clerk – Import', 'Office clerk', P, 'Students → Import from Excel', 'On a phone, import the CSV file.', 'test-files/students-import-3-rows.csv', '"All 3 rows are ready.", then "3 students imported".', 'Medium'),
    ('Office clerk – Import', 'Office clerk', C, 'Students → Import from Excel', 'Choose the good file a second time.', 'test-files/students-import-5-good.xlsx', '"All children of this file are already in the school. There is nothing to import." Nobody is added twice.', 'High'),
    ('Office clerk – Import', 'Office clerk', C, 'Students → Import from Excel', 'Choose the PDF file.', 'test-files/not-a-photo.pdf', '"This file type is not allowed". Nothing imported.', 'Medium'),
    ('Office clerk – Leaving', 'Office clerk', B, 'Nikhil Sonawane → Mark as left school', 'Open Nikhil Sonawane. Tap "Mark as left school" at the bottom. Choose a reason, add a note, confirm.', 'Reason: Joined another school; note: Moved to TMC School No. 12', 'Without a reason it cannot be saved. Then an amber note says "Left school", the date and the reason. Nikhil is no longer in the Std 3 A attendance list.', 'High'),
    ('Office clerk – Leaving', 'Office clerk', B, 'Nikhil Sonawane → Leaving certificate', 'Tap "Leaving certificate", then "Print / Save PDF".', '', 'Certificate with school name, GR number, name, parents, date of birth, last class, attendance, date of leaving, reason and your note. Print / save as PDF opens; nothing is cut off.', 'High'),
    ('Office clerk – Leaving', 'Office clerk', C, 'Riya Kale → (address)/certificate', 'Open Riya Kale, add /certificate at the end of the address.', '', 'Message "This child is still studying here. Mark the child as left before printing the certificate."', 'Low'),
    ('Office clerk – Search', 'Office clerk', B, 'Students → search', 'Search "Lata". Then tick "Search all years".', 'Lata', 'Without the tick: "No child matches this search". With the tick: Lata Bhalerao, "Left school".', 'High'),
    ('Office clerk – Search', 'Office clerk', B, 'Lata Bhalerao → Re-admit', 'Open Lata. Tap "Re-admit", choose Std 3 A, confirm.', 'Std 3 A', '"Lata Bhalerao is back in Std 3 A". Lata is "Studying" in Std 3 A and appears in Std 3 A attendance. Her old year stays under "Past years".', 'High'),
    ('Office clerk – Health', 'Office clerk', B, 'Swati Gholap → Health', 'Open Swati Gholap, tab Health.', '', 'Message "The last check-up says this child needs to see a doctor again." with the note about her eyes.', 'Medium'),
    ('Office clerk – Students', 'Office clerk', C, 'Students → class, More filters', 'Choose the class Std 4 A. Tap "More filters" and choose the status "Left school", then "All".', '', 'The list and the count ("… children") change with each filter.', 'Medium'),
    ('Office clerk – Students', 'Office clerk', C, 'Students → Excel', 'Tap "Excel" at the top right.', '', 'An Excel file with the children of the list downloads and opens.', 'Low'),
    ('Office clerk – Register', 'Office clerk', C, 'Attendance → Attendance register → Month', 'Choose Std 1 A and this month. Tap "Download Excel", then "Print / Save PDF".', '', 'Grid of children × days with P / A / L / LT, grey holidays, "Present each day" row. Excel downloads. The print shows the whole register on one page, with the column "%" at the right and the last child at the bottom.', 'High'),
    ('Office clerk – Register', 'Office clerk', C, 'Attendance register → Day, Week, Other dates', 'Choose "Day", then "Week", then "Other dates" with the first and last day of a holiday month. Use the arrows beside the date.', '', 'Each shows exactly the chosen time, and the numbers change with it. "To" before "From" is refused with a message.', 'Medium'),
    ('Office clerk – Register', 'Office clerk', C, 'Attendance register → All classes', 'Choose "All classes" and "Month". Tap a class. Go back. Tap "Download Excel".', '', 'One line per class with days taken, present, leave, absent and %. A tap opens the class for the same month. The Excel file has a sheet "Classes", a sheet "Children" and one sheet for every class.', 'Medium'),
    # ---- Principal
    ('Principal – Today', 'Principal', B, 'Today', 'Log in as the principal.', 'principal@demo.test', 'A large card with the date, "Namaste …" and how many classes have not taken attendance yet. Beside or below it six coloured numbers: came, absent, attendance missing, students, health follow-ups, topics taught. Then one line per class (a table on a computer): a green, orange and red bar and "… of …". Tapping a number or a line opens its page.', 'High'),
    ('Principal – Today', 'Principal', B, 'Today', 'Look at the classes on top of the list.', '', 'Classes still waiting come first in amber with "Not taken yet" and the teacher\'s name (at the start: Std 1 A, Sunita Patil and Std 3 A, Kavita Jadhav). After a teacher saves, the class moves down and shows its bar.', 'High'),
    ('Principal – Today', 'Principal', B, 'Today → forgotten days', 'Find the line "1 class did not take attendance on an earlier day" and tap it. (No such line: every class has its attendance. Write "Skipped".)', '', 'Attendance opens. Under "Attendance missing on earlier days" stands each such class with the day and its teacher (with fresh test data: Std 3 A, Kavita Jadhav). A tap opens the sheet of that day.', 'High'),
    ('Principal – Today', 'Principal', P, 'Today → Absent several days in a row', 'Find Kiran Thakur (tap "Show all …" if needed). Tap her name.', 'Kiran Thakur', 'Kiran Thakur, "5 days, Std 4 A". Her page opens with "Studies": the last days are red in the calendar.', 'High'),
    ('Principal – Today', 'Principal', B, 'Today → Children who often miss school', 'Look at the list.', '', 'Kiran Thakur is listed with her % (below 75%) and Std 4 A.', 'Medium'),
    ('Principal – Today', 'Principal', B, 'Today (further down)', 'Scroll down.', '', '"Birthday today: Ishaan Jagtap (Std 2 A)". Also "Children who came, last 2 weeks (%)" as bars and "Topics taught, class by class".', 'Medium'),
    ('Principal – Today', 'Principal', B, 'Today', 'Find the number "Health follow-ups, should see the doctor again" and tap it.', '', 'The list shows each child, the date, the doctor\'s note and buttons to call. Swati Gholap is in it.', 'Medium'),
    ('Principal – Attendance', 'Principal', B, 'Attendance', 'Open Attendance. Tap a class that is done. Change one mark and save.', '', '"… of 8 classes taken": classes that wait are amber and on top, the others show their bar and "… of …". Beside or below are the absent children with buttons to call. The principal can change and save.', 'High'),
    ('Principal – Attendance', 'Principal', B, 'Attendance → class → Date', 'Open a class, tap the date and choose a day about 10 days ago. Change one mark. Save.', 'a green day about 10 days ago', 'Saved (the principal may correct old days; a teacher may not).', 'Medium'),
    ('Principal – Staff', 'Principal', C, 'More → Teachers & staff → Add teacher or staff', 'Add a new teacher.', 'Name: QA Teacher Two; Mobile 9820000099; Role Teacher', 'Box "Login details" with a temporary password. "Copy message" → "Copied…"; pasted somewhere, it is a ready text with a link. The box stays open until you tap "Done". The teacher is in the Active list.', 'High'),
    ('Principal – Staff', 'Principal', C, 'Teachers & staff → Add', 'Try to add someone with a mobile number already used.', 'Mobile 9820000004', 'Not added. "Someone already uses this mobile number or email. Look for them in the Active and Inactive lists." The mobile number box is red; what you typed is still there.', 'Medium'),
    ('Principal – Staff', 'Principal', C, 'Teachers & staff → Neha Joshi → Classes', 'Open Neha Joshi, tab "Classes". Add: Std 2 A, Subject teacher, subject English. Then log in as Neha.', 'newteacher@demo.test / NehaQa@2026', 'The class shows in her list. Neha\'s Today page now shows English (Std 2 A) under "Topics taught".', 'High'),
    ('Principal – Staff', 'Principal', C, 'Neha Joshi → Reset password', 'Tap "Reset password" and confirm. Tap "Copy message". Send the message to yourself and open its link on a phone where nobody is logged in. Tap "Log in".', '', 'The link opens the login page with number and password filled in. After "Log in" Neha must choose her own password again. Her old password stops working. The same link opened a second time says "This link was used before".', 'High'),
    ('Principal – Staff', 'Principal', C, 'QA Teacher Two → Make inactive', 'Tap "Make inactive" and confirm. Try to log in as that teacher. Then "Make active again".', '', 'Teacher moves to the "Inactive" tab and cannot log in ("This account is inactive…"). After "Make active again" login works.', 'Medium'),
    ('Principal – Classes', 'Principal', C, 'More → Classes & subjects', 'Tap Std 4 A: its page opens. Type "Computer, Drawing" in "New subjects" and tap Add. Tap the pencil beside Drawing and change it to "Art". Then delete both (bin) and confirm.', 'Computer, Drawing', 'The page shows the class teacher, the children and the subjects. Two subjects appear at once; the name changes; then both are gone.', 'Medium'),
    ('Principal – Classes', 'Principal', C, 'Classes & subjects → Class levels', 'Open "Class levels".', '', 'Levels Balwadi to Std 7, each with "After this comes"; Std 7 says "Nothing, it is the last class".', 'Low'),
    ('Principal – Classes', 'Principal', C, 'Classes & subjects → Activities', 'Add a new activity. Tap "0 members". Search Kiran and tick her, then search Riya and tick her. Save.', 'Chess club; Kiran Thakur, Riya Kale', 'While searching it says "2 children chosen": the first tick is not lost. After Save the activity shows "2 members".', 'Low'),
    ('Principal – Syllabus', 'Principal', C, 'Syllabus → a class → Whole year → Edit the plan', 'Open this month, paste 3 topics (one per line), tap "Add these topics". Remove one of them. Take the ticks away under "The same plan also for", then Save. Look at a topic that is already taught.', 'Topic A / Topic B / Topic C', 'The 2 topics that are left stand in this month; a taught topic has a lock instead of the delete button ("Already taught, so it cannot be removed"). Other classes did not change.', 'Medium'),
    ('Principal – Syllabus', 'Principal', C, 'Syllabus', 'Look at the table of classes, tap another month in the line of months, then a class.', '', 'For every class: how many topics of the month are taught, how many are still open from earlier months (orange), and how much of the year is done. A tap on a class opens its topics of that month.', 'Medium'),
    ('Principal – Holidays', 'Principal', C, 'More → Holidays', 'Add a holiday of 3 days next month: choose "First day" and "Last day". Then delete it.', 'QA Holiday, 3 days next month, type Holiday', '"3 days added". One line under "Coming up" with both dates and "3 days". Deleting removes all three. (Do NOT add a holiday for today.)', 'Medium'),
    ('Principal – Results', 'Principal', C, 'Marks → Results', 'Choose "All classes". Tap a class. Tap "Print the list", then "Download Excel".', '', 'One line per class: "All marks are entered", or which subject is missing and its teacher; at the end the average. The list of a class prints on one page.', 'High'),
    ('Principal – Years', 'Principal', C, 'More → Academic years', 'Look at the list.', '', '2026-27 "Current", older years "Closed", each with dates, classes and number of students (not 0).', 'Medium'),
    ('Principal – Years', 'Principal', C, 'Academic years → (closed year) → Open this year', 'Open the last closed year. Look at Today, Students and Attendance. Close the app completely and open it again.', '', 'Coloured line "You are looking at 2025-26 …" on every screen, no buttons to add or change. After opening the app again you are in 2026-27.', 'Medium'),
    ('Principal – Years', 'Principal', C, 'Academic years → Start new academic year', 'Go through the 4 steps for 2027-28: name and dates, classes, children, check. On the last step look at "Taken over from the old year" and leave everything on. Tap "Create the new year". Tap "Back to academic years".', '2027-28', '"2027-28 is ready" with counts. The list shows 2027-28 as "Next year" and "Starts by itself on (date)". Everybody still works in 2026-27; "Start new academic year" is gone.', 'High'),
    ('Principal – Years', 'Principal', C, 'Students → Add student', 'After the test before: tap "Add student". Look at the first question. Choose "2027-28, from …" and a class. Then tap "Cancel".', '', 'The form first asks "For which school year?" 2026-27 is chosen. After choosing 2027-28 the class box lists the classes of the new year.', 'Medium'),
    ('Principal – Years', 'Principal', C, 'Academic years → 2027-28 → Discard and prepare again', 'Tap "Discard and prepare again", read the text and confirm. Then prepare 2027-28 again as before and leave it.', '', '2027-28 disappears, and all children are in their classes of 2026-27 as before. "Start new academic year" is back. The second time works like the first.', 'High'),
    ('Principal – Years', 'Principal', C, 'Academic years → (closed year) → Unlock for corrections', 'Unlock the last closed year for 30 minutes with a reason. Then tap "Close for changes now".', '30 minutes; reason: QA test', '"Can be corrected until (time)", then "Closed" again. The activity log shows "Unlocked a year".', 'Low'),
    ('Principal – School', 'Principal', C, 'More → School settings → This school', 'Change the phone number and save. Tap "Upload school logo" and choose the logo.', 'Phone 022 2500 0099; test-files/school-logo.png', '"Saved". The new logo appears at the top left of the app instead of the Signal Shala logo, and on report cards.', 'Medium'),
    ('Principal – School', 'Principal', C, 'School settings → This school', 'Look at "Register number prefix" and "Days teachers can change old attendance".', '', 'Help text shows the next register number (e.g. "Next register number will be SS-…"). Do not change weekly holidays.', 'Low'),
    ('Principal – Activity log', 'Principal', C, 'More → Activity log', 'Filter Person = Sunita Patil, then Kind of change = Attendance. Use "Older" / "Newer".', '', 'Shows who changed what and when, e.g. "Saved attendance" with "Std 1 A", the date, how many were present and absent, and the name Sunita Patil below. Filters and pages work.', 'Medium'),
    ('Principal – Phone', 'Principal', P, 'All pages on a phone', 'On a phone, open every page from the bottom bar and "More".', '', 'Every page fits the screen (no sideways scroll), all buttons can be tapped, nothing is hidden behind the bottom bar.', 'High'),
    # ---- Owner
    ('Trust owner', 'Trust owner', B, 'Name of the school (at the top)', 'Tap the name of the school. Switch to "Signal Shala, Nerul". Then switch back to Thane.', 'owner@demo.test', 'Nerul data is shown and the app turns orange; back in Thane it is blue again.', 'High'),
    ('Trust owner', 'Trust owner', B, 'Teachers & staff → Roles and permissions', 'Tap "Add a role". Name it, choose "Whole school", tick "Take attendance" and "See and print overview, results and registers". Save. Then add a person with this role and log in as them on another phone.', 'Role: Coordinator; login name qa.coordinator', 'The person can take attendance of every class and see results. "Marks", "Teachers & staff" and the school settings are not in their menu.', 'High'),
    ('Trust owner', 'Trust owner', B, 'Roles and permissions → Teacher', 'Take the tick away at "Enter marks and report cards" and save. Look at the app as Sunita (close and open it). Then "Back to the usual permissions" and save.', '', 'Without the tick, Sunita has no "Marks" in the menu. Afterwards it is there again.', 'High'),
    ('Trust owner', 'Trust owner', C, 'School settings → All schools', 'Look at the schools. Add a school. Open it with "Work in this school", then go back to Thane the same way.', 'QA School, Kalyan', 'Both schools with students, teachers and attendance. The new school is added; its Today page has a blue block with the first step to set it up.', 'Low'),
    ('Trust owner – second school', 'Teacher (2nd school)', P, 'Today', 'Log in as Imran.', 'imran@demo.test', 'Only Signal Shala, Nerul is shown, in orange. Thane children are not visible.', 'Medium'),
    # ---- Colours
    ('Colours', 'Principal', B, 'More → School settings → Colours', 'Open the Colours tab.', '', 'An example of the app on top, then 10 round colours ("Blue" has a tick), a slider "Any other colour", "From the school\'s logo" (when there is a logo) and "From a photo", "How colourful" and the switch "Easier to read".', 'High'),
    ('Colours', 'Principal', B, 'School settings → Colours', 'Tap "Green". Look at the example. Tap "Cancel".', '', 'The new colour spreads over the whole screen from your finger. Two buttons appear: "Use for the whole school" and "Cancel". Cancel brings the blue back.', 'High'),
    ('Colours', 'Principal + Teacher', B, 'School settings → Colours', 'Tap "Purple", then "Use for the whole school". On another phone, log in (or reload) as Sunita.', 'sunita@demo.test', '"Everyone in the school now sees these colours." Sunita\'s app is purple too.', 'High'),
    ('Colours', 'Principal', B, 'School settings → Colours', 'Tap "Pink", but do not save: open Students from the menu.', '', 'Students has the school\'s colour again. Nobody else saw the pink.', 'Medium'),
    ('Colours', 'Principal', B, 'Colours → Any other colour', 'Push the slider slowly from the left end to the right end and stop at a few places.', '', 'The app takes the colour under your finger. Every text stays easy to read, whatever you choose.', 'Medium'),
    ('Colours', 'Principal', B, 'Colours → From a photo', 'Tap "From a photo" and choose the logo.', 'test-files/school-logo.png', 'The app takes the main colour of the picture.', 'Medium'),
    ('Colours', 'Principal', B, 'Colours → How colourful', 'Choose "Orange", then "Soft", "Clear" and "Bright" one after the other.', '', 'Soft is pale, Bright is the strongest. The example changes at once.', 'Low'),
    ('Colours', 'Principal', B, 'Colour: Orange, Bright', 'Use it for the school. Open Today, Take attendance, Students, a child, Syllabus and Marks.', '', 'All pages are orange and everything is easy to read. Absent is still red, present still green, waiting still amber.', 'High'),
    ('Colours', 'Teacher', P, 'Your picture (top right) → Me → My colours', 'As Sunita, tap "My own", then "Blue-green" or any other colour. Close the app and open it again. Log in as Kavita on another phone.', '', 'Sunita keeps the own colour, no save button is needed. Kavita still has the school\'s colour.', 'High'),
    ('Colours', 'Teacher', P, 'Me → My colours', 'Switch on "Easier to read". Open Today and Take attendance, also outside in the sun if possible. Then tap "Same as the school".', '', 'Darker letters and thicker lines everywhere. "Same as the school" brings the school\'s colours back.', 'High'),
    ('Colours', 'Any', P, 'Phone in dark mode', 'Turn on Dark mode in the phone settings. Open the app.', '', 'The app stays light.', 'Low'),
    ('Colours', 'Principal', B, 'School settings → Colours', 'At the end of testing: choose "Blue", "Clear", "Easier to read" off → "Use for the whole school".', '', 'The school is blue again.', 'High'),
    # ---- General
    ('General', 'Any', P, 'Every page', 'Use a small phone (or the smallest screen you have). Open each page.', '', 'No page scrolls sideways; text is not cut; buttons are big enough to tap with a thumb.', 'High'),
    ('General', 'Any', P, 'Any page', 'Turn the phone sideways (landscape) on Today and Take attendance.', '', 'Pages still work and look fine.', 'Low'),
    ('General', 'Any', P, 'Today (or Me) → "Put Signal School on your phone"', 'Tap "Install" and agree. Open the app from the home screen. (Chrome offers this only when the app link starts with https. No button? Chrome menu ⋮ → "Add to Home screen". iPhone: Share → "Add to Home Screen".)', '', 'Opens like an app (no browser address bar), with the Signal School icon. The card with "Install" is gone.', 'High'),
    ('General', 'Any', P, '? buttons', 'Tap the "?" on Today, Students, Syllabus, Academic years.', '', 'A short help text in simple words appears.', 'Low'),
    ('General', 'Any', P, 'Language check (मराठी / ગુજરાતી)', 'Switch to मराठी and then ગુજરાતી. Open Today, Attendance, Students, a student, Me.', '', 'All words in that language and easy to read. Write in Comments any English words left or wrong spellings.', 'Medium'),
    ('General', 'Any', B, 'Phone Back button / browser Back', 'Move through several pages and press Back.', '', 'Back goes to the previous page every time (does not exit the app unexpectedly).', 'Medium'),
    ('General', 'Any', P, 'Every page (cheapest phone you have)', 'Open a class, a child and the class diary by tapping their buttons, and close them again. Tap quickly, without waiting. Do the same with the tabs at the bottom.', '', 'The button opens into its page or window and folds back when you close it. It is quick and smooth; the app never makes you wait for a movement and no tap gets lost.', 'High'),
    ('General', 'Any', P, 'Phone settings → Accessibility → Remove animations', 'Turn "Remove animations" on (iPhone: "Reduce motion"). Open a class and a child. Turn it off again at the end.', '', 'Pages open at once, without any movement. Everything else works the same.', 'Low'),
    ('General', 'Any', P, 'Today → "Put Signal School on your phone"', 'On a phone where the app is not installed: tap "Not now". Close the app and open it again.', '', 'The card does not come back on Today. Under Me it is still there.', 'Low'),
    ('General', 'Any', C, 'Computer, big window', 'Open on a computer. Make the window narrow, then wide.', '', 'Wide: side menu with groups "Every day", "School setup", "Other". Narrow: bottom bar like the phone.', 'Medium'),
    ('General – Search', 'Principal', B, 'Magnifying glass (computer: Ctrl K)', 'Type a part of a child\'s name. Then "kiran health". Then "logo". Then "report card kiran". Tap the first line each time.', 'Kiran Thakur', 'The child opens. "kiran health" opens Kiran\'s tab Health. "logo" opens School settings and the logo is marked for a moment. "report card kiran" opens the report card.', 'High'),
    ('General – Search', 'Teacher', P, 'Magnifying glass', 'As Sunita, search "staff", "holiday", "text size".', '', 'No page appears that a teacher may not open. Holidays are found. "text size" opens Me at the letter size.', 'Medium'),
    ('General', 'Principal', C, 'New (above the menu)', 'On a computer open Syllabus, click "New" → "Add student", then Cancel. Click the button with the lines at the top left.', '', 'The form for a new child opens at once. The menu becomes small and shows only pictures; it stays so after a reload.', 'Medium'),
    ('General', 'Principal', C, 'Students (computer)', 'Click "Name" at the top of the table, twice. Then click anywhere on a row.', '', 'The children are ordered A to Z, then Z to A. The row lights up under the mouse and opens the child.', 'Medium'),
    ('General', 'Any', B, 'Buttons, rows and tabs', 'Move the mouse over them (computer) and press them (phone), also with another colour of the school.', '', 'Everything that can be tapped changes a little under the mouse and stays readable. A button keeps its round shape when pressed; a circle spreads from the finger.', 'Low'),
    ('General', 'Any', B, 'Slow internet', 'In Chrome, use a slow connection (or weak mobile signal). Open Today and Students.', '', 'Pages show a loading state and then load; nothing breaks.', 'Low'),
]


def build():
    wb = Workbook()
    thin = Side(style='thin', color='D9D9D9')
    border = Border(left=thin, right=thin, top=thin, bottom=thin)
    head_fill = PatternFill('solid', fgColor=BLUE)
    head_font = Font(bold=True, color='FFFFFF')
    wrap = Alignment(wrap_text=True, vertical='top')

    def header(ws, cols, widths):
        ws.append(cols)
        for i, w in enumerate(widths, 1):
            c = ws.cell(row=1, column=i)
            c.fill, c.font, c.border = head_fill, head_font, border
            c.alignment = Alignment(wrap_text=True, vertical='center')
            ws.column_dimensions[get_column_letter(i)].width = w
        ws.freeze_panes = 'A2'
        ws.row_dimensions[1].height = 30

    def rows(ws, data):
        for r in data:
            ws.append(list(r))
            for c in ws[ws.max_row]:
                c.alignment, c.border = wrap, border

    # Start here
    ws = wb.active
    ws.title = 'Start here'
    ws.column_dimensions['A'].width = 110
    lines = [
        ('Signal School – manual testing', Font(bold=True, size=16, color=BLUE)),
        ('Read the PDF guide first (Signal-School-QA-Guide.pdf). It explains the school, the app and how to test.', None),
        ('', None),
        ('How to use this file', Font(bold=True, size=12)),
        ('1. Go to the sheet "Test cases". Do the tests from top to bottom (some tests use what an earlier test did).', None),
        ('2. For each row: log in as the person in "Who logs in" (see sheet "Logins"), follow "Steps", use "Test data".', None),
        ('3. Compare what you see with "Expected result". Choose a Status: Pass, Fail, Blocked or Skipped.', None),
        ('4. Write anything odd in "Comments" – even small things (a word cut off, a slow page, a confusing button).', None),
        ('5. For every Fail, add a row in the sheet "Bugs" with a screenshot name. Put the screenshots in one folder.', None),
        ('6. The sheet "Summary" counts Pass / Fail automatically.', None),
        ('', None),
        ('Status meaning', Font(bold=True, size=12)),
        ('Pass – works as written.   Fail – something is different or broken.   Blocked – could not test (e.g. earlier step failed).', None),
        ('Skipped – not tested on purpose (write why).   Not run – not done yet.', None),
        ('', None),
        ('Good to know', Font(bold=True, size=12)),
        ('• "Phone" tests: use a real Android phone with Chrome. "Computer" tests: Chrome on a laptop/desktop. "Phone + Computer": do both.', None),
        ('• The files to upload (photos, Excel sheets) are in the folder "test-files" next to this file. Copy them to the phone first.', None),
        ('• The children and people are made-up test data. Change and add things freely.', None),
        ('• If the data gets mixed up and tests cannot continue, ask for a "test data reset" (everything goes back to the start).', None),
        ('• Never use real children\'s names, photos or phone numbers while testing.', None),
    ]
    for text, font in lines:
        ws.append([text])
        cell = ws.cell(row=ws.max_row, column=1)
        cell.alignment = Alignment(wrap_text=True, vertical='top')
        if font:
            cell.font = font

    # Test cases
    ws = wb.create_sheet('Test cases')
    cols = ['ID', 'Area', 'Who logs in', 'Device', 'Where (screen / path)', 'Steps', 'Test data', 'Expected result', 'Priority', 'Status', 'Comments', 'Tested on (date)', 'Tester']
    header(ws, cols, [8, 18, 16, 12, 26, 48, 26, 52, 9, 11, 34, 13, 12])
    prefix = {}
    data = []
    for area, who, device, where, steps, tdata, expected, prio in CASES:
        key = area.split(' – ')[0]
        code = {'Login': 'LG', 'Teacher': 'TC', 'Office clerk': 'CL', 'Principal': 'PR', 'Trust owner': 'OW', 'Colours': 'LK', 'General': 'GN'}[key]
        prefix[code] = prefix.get(code, 0) + 1
        data.append((f'{code}-{prefix[code]:02d}', area, who, device, where, steps, tdata, expected, prio, 'Not run', '', '', ''))
    rows(ws, data)
    n = len(data) + 1
    dv = DataValidation(type='list', formula1='"' + ','.join(STATUSES) + '"', allow_blank=False)
    ws.add_data_validation(dv)
    dv.add(f'J2:J{n}')
    for status, color in [('Pass', 'C6EFCE'), ('Fail', 'FFC7CE'), ('Blocked', 'FFEB9C'), ('Skipped', 'E7E6E6')]:
        ws.conditional_formatting.add(f'J2:J{n}', FormulaRule(formula=[f'$J2="{status}"'], fill=PatternFill('solid', fgColor=color)))
    ws.conditional_formatting.add(f'I2:I{n}', FormulaRule(formula=['$I2="High"'], font=Font(bold=True, color=RED)))
    ws.auto_filter.ref = f'A1:M{n}'

    # Logins
    ws = wb.create_sheet('Logins')
    header(ws, ['Role', 'Name', 'Email', 'Mobile', 'Password', 'What to use it for'], [18, 18, 24, 14, 24, 70])
    rows(ws, LOGINS)

    # Test data
    ws = wb.create_sheet('Test data')
    header(ws, ['Child', 'Class', 'About', 'Used for'], [18, 20, 60, 50])
    rows(ws, CHILDREN)
    ws.append([])
    ws.append(['File (folder test-files)', 'What it is', 'Used for'])
    for c in ws[ws.max_row]:
        c.fill, c.font = head_fill, head_font
    rows(ws, FILES)
    ws.append([])
    ws.append(['Schools: Signal Shala, Thane (Balwadi to Std 7, blue) and Signal Shala, Nerul (Balwadi to Std 2, orange).'])
    ws.append(['The school is closed on Sundays: then nobody is asked for attendance. Test attendance on another day, or ask for a "test data reset": the day of the reset is always a school day (after a reset on a Sunday the school is closed on Mondays instead).'])

    # Bugs
    ws = wb.create_sheet('Bugs')
    header(ws, ['Bug no.', 'Test case ID', 'Screen', 'What happened', 'What should happen', 'Steps to see it again', 'Phone / Computer (model, browser)', 'Screenshot file', 'How bad (Blocker / Major / Minor / Cosmetic)', 'Date', 'Fixed? (for developer)'],
           [8, 12, 20, 40, 34, 40, 22, 18, 16, 12, 14])
    for i in range(1, 41):
        ws.append([i] + [''] * 10)
        for c in ws[ws.max_row]:
            c.alignment, c.border = wrap, border
    sev = DataValidation(type='list', formula1='"Blocker,Major,Minor,Cosmetic"', allow_blank=True)
    ws.add_data_validation(sev)
    sev.add('I2:I41')

    # Summary
    ws = wb.create_sheet('Summary')
    ws.column_dimensions['A'].width = 26
    for col in 'BCDEFG':
        ws.column_dimensions[col].width = 11
    ws.append(['Area', 'Total', 'Pass', 'Fail', 'Blocked', 'Skipped', 'Not run'])
    for c in ws[1]:
        c.fill, c.font, c.border = head_fill, head_font, border
    groups = []
    for area in [c[0] for c in CASES]:
        g = area.split(' – ')[0]
        if g not in groups:
            groups.append(g)
    rng = f"'Test cases'!$B$2:$B${n}"
    srng = f"'Test cases'!$J$2:$J${n}"
    for g in groups:
        r = ws.max_row + 1
        ws.append([g, f'=COUNTIF({rng},"{g}*")'] + [f'=COUNTIFS({rng},"{g}*",{srng},"{s}")' for s in ['Pass', 'Fail', 'Blocked', 'Skipped', 'Not run']])
    ws.append(['All tests', f'=COUNTA({srng})'] + [f'=COUNTIF({srng},"{s}")' for s in ['Pass', 'Fail', 'Blocked', 'Skipped', 'Not run']])
    for c in ws[ws.max_row]:
        c.font = Font(bold=True)
    for row in ws.iter_rows(min_row=2, max_row=ws.max_row):
        for c in row:
            c.border = border

    OUT.parent.mkdir(parents=True, exist_ok=True)
    wb.save(OUT)
    print(f'{OUT}: {len(CASES)} test cases')


if __name__ == '__main__':
    build()

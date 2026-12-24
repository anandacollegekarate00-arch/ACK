# Parent-Student Linking System Implementation Guide

## Overview

This implementation provides an **admin-controlled parent-student linking system** with secure codes, 24-hour expiration, audit trails, and comprehensive RLS policies. Parents can redeem codes to link their accounts to students, eliminating the need for admin approval workflows.

---

## 🔐 Security Features

### Code Generation

- **8-character alphanumeric codes** (format: `XXXX-XXXX`)
- **Bcrypt hashing** - plain codes never stored in database
- **24-hour expiration** - automatic cleanup
- **One-time use** - codes marked as redeemed after use
- **Revocation** - admins can revoke codes before redemption

### Database Security

- **Row Level Security (RLS)** enabled on all tables
- **Server-side enforcement** - all operations via SECURITY DEFINER functions
- **Audit trail** - complete history of all linking operations
- **Race condition protection** - PostgreSQL row locking during redemption

---

## 📊 Database Schema

### Tables Created

#### `linking_codes`

Stores admin-generated codes for parent-student linking.

| Column        | Type        | Description                                |
| ------------- | ----------- | ------------------------------------------ |
| `id`          | UUID        | Primary key                                |
| `code_hash`   | TEXT        | Bcrypt hash of the code (never plain text) |
| `student_id`  | UUID        | Reference to students table                |
| `created_by`  | UUID        | Admin who created the code                 |
| `created_at`  | TIMESTAMPTZ | Creation timestamp                         |
| `expires_at`  | TIMESTAMPTZ | Expiration timestamp (24 hours)            |
| `redeemed_at` | TIMESTAMPTZ | Redemption timestamp (NULL if unredeemed)  |
| `redeemed_by` | UUID        | Parent who redeemed (NULL if unredeemed)   |
| `is_revoked`  | BOOLEAN     | Revocation status                          |
| `revoked_at`  | TIMESTAMPTZ | Revocation timestamp                       |
| `revoked_by`  | UUID        | Admin who revoked                          |

**Indexes:**

- `idx_linking_codes_student_id` - Student lookups
- `idx_linking_codes_code_hash` - Fast hash verification
- `idx_linking_codes_expires_at` - Expiration cleanup
- `idx_linking_codes_active` - Active code queries (partial index)

#### `linking_audit`

Complete audit trail for all linking operations.

| Column            | Type        | Description                   |
| ----------------- | ----------- | ----------------------------- |
| `id`              | UUID        | Primary key                   |
| `action`          | TEXT        | Action type (enum)            |
| `parent_id`       | UUID        | Parent account involved       |
| `student_id`      | UUID        | Student involved              |
| `linking_code_id` | UUID        | Code involved (if applicable) |
| `performed_by`    | UUID        | User who performed action     |
| `performed_at`    | TIMESTAMPTZ | Action timestamp              |
| `metadata`        | JSONB       | Additional context            |

**Action Types:**

- `code_generated` - Admin generated a new code
- `code_redeemed` - Parent redeemed a code
- `code_revoked` - Admin revoked a code
- `code_expired` - Code expired automatically
- `manual_link_created` - Admin manually linked
- `link_removed` - Admin removed a link
- `redemption_failed` - Failed redemption attempt

**Indexes:**

- `idx_linking_audit_parent_id` - Parent history
- `idx_linking_audit_student_id` - Student history
- `idx_linking_audit_performed_at` - Chronological queries
- `idx_linking_audit_action` - Action-based queries

---

## 🔧 Database Functions

### Admin Functions

#### `generate_linking_code(student_id UUID)`

**Returns:** Plain code string (shown only once)

Generates a secure 8-character linking code for a student.

**Security:**

- Only staff (coaches/captains) can call
- Code is hashed before storage
- Creates audit log entry

**Example:**

```sql
SELECT generate_linking_code('uuid-of-student');
-- Returns: "A3F7-9K2M"
```

#### `revoke_linking_code(code_id UUID)`

**Returns:** BOOLEAN (success)

Revokes an unused linking code.

**Security:**

- Only staff can call
- Cannot revoke redeemed codes
- Creates audit log entry

**Example:**

```sql
SELECT revoke_linking_code('uuid-of-code');
```

#### `manual_link_parent_student(parent_id UUID, student_id UUID)`

**Returns:** BOOLEAN (TRUE if new link created, FALSE if already linked)

Manually links a parent to a student without a code.

**Security:**

- Only staff can call
- Verifies parent and student exist
- Creates audit log entry

**Example:**

```sql
SELECT manual_link_parent_student('parent-uuid', 'student-uuid');
```

#### `remove_parent_student_link(parent_id UUID, student_id UUID)`

**Returns:** BOOLEAN (success)

Removes a parent-student link.

**Security:**

- Only staff can call
- Creates audit log entry

**Example:**

```sql
SELECT remove_parent_student_link('parent-uuid', 'student-uuid');
```

#### `get_active_linking_codes(student_id UUID)`

**Returns:** TABLE (id, student_id, created_by_name, created_at, expires_at, is_expired)

Lists all active codes for a student.

**Security:**

- Only staff can call
- Shows unredeemed, non-revoked codes only

**Example:**

```sql
SELECT * FROM get_active_linking_codes('student-uuid');
```

### Parent Functions

#### `redeem_linking_code(code TEXT, parent_id UUID)`

**Returns:** JSONB with redemption result

Redeems a linking code to establish parent-student relationship.

**Security:**

- Parent can only redeem for themselves
- Uses row locking to prevent race conditions
- Verifies parent role
- Creates audit log entry

**Returns:**

```json
{
  "success": true,
  "student_id": "uuid",
  "link_created": true,
  "was_already_linked": false
}
```

**Example:**

```sql
SELECT redeem_linking_code('A3F7-9K2M', 'parent-uuid');
```

### Maintenance Functions

#### `cleanup_expired_codes()`

**Returns:** INTEGER (count of expired codes marked)

Scheduled function to mark expired codes in audit trail.

**Usage:**

- Run via cron or pg_cron
- Recommended: hourly or daily
- System-level operation

---

## 🎨 UI Components

### Admin Components

#### `GenerateLinkingCodeModal`

Modal for generating a new linking code.

**Features:**

- Shows student information
- Generates 8-character code
- Copy code button
- Copy instructions button (formatted for sharing via WhatsApp)
- Warning that code is shown only once
- 24-hour expiration notice

**Props:**

```typescript
{
  student: Student;
  onClose: () => void;
  onGenerate: (studentId: string) => Promise<string>;
}
```

#### `ManualLinkParentStudentModal`

Modal for manually linking a parent to a student.

**Features:**

- Shows student information
- Dropdown to select existing parent account
- Filters out already-linked parents
- Warning about bypassing standard process
- Success confirmation

**Props:**

```typescript
{
  student: Student;
  profiles: Profile[];
  parentLinks: ParentStudentLink[];
  onClose: () => void;
  onLink: (parentId: string, studentId: string) => Promise<boolean>;
}
```

#### `ViewActiveLinkingCodesModal`

Modal for viewing and managing active codes for a student.

**Features:**

- Lists all unredeemed, non-revoked codes
- Shows creation date, expiration, creator
- Revoke button for each active code
- Shows expired status
- Auto-refresh after revocation

**Props:**

```typescript
{
  student: Student;
  onClose: () => void;
  onRevoke: (codeId: string) => Promise<boolean>;
  onGetCodes: (studentId: string) => Promise<CodeInfo[]>;
}
```

### Parent Components

#### `RedeemLinkingCodeModal`

Modal for parents to redeem a linking code.

**Features:**

- Auto-formatting (XXXX-XXXX)
- Clear instructions
- Error handling
- Success confirmation
- Help text for expired codes

**Props:**

```typescript
{
  parentId: string;
  onClose: () => void;
  onRedeem: (code: string, parentId: string) => Promise<RedemptionResult>;
}
```

---

## 📱 User Flows

### Admin Flow: Generate Linking Code

1. Admin opens student profile
2. Clicks "Generate Linking Code" button
3. Modal shows student details and explanation
4. Admin clicks "Generate Linking Code"
5. System generates 8-character code (e.g., `A3F7-9K2M`)
6. Admin can:
   - Copy code
   - Copy instructions formatted for parent
7. Admin shares code with parent via WhatsApp/SMS
8. Code expires in 24 hours

### Admin Flow: Manual Link

1. Admin opens student profile
2. Clicks "Manual Link" button
3. Modal shows dropdown of available parent accounts
4. Admin selects parent
5. System creates immediate link
6. Success confirmation shown

### Admin Flow: View/Revoke Codes

1. Admin opens student profile
2. Clicks "View Active Codes" button
3. Modal lists all unredeemed codes
4. Each code shows:
   - Creation date/time
   - Expiration date/time
   - Creator name
   - Active/Expired status
5. Admin can revoke any active code
6. Revoked codes disappear from list

### Parent Flow: Redeem Code

1. Parent logs into their account
2. Navigates to "My Children" section
3. Clicks "Link New Child" button
4. Modal opens with code entry field
5. Parent enters code (auto-formatted as XXXX-XXXX)
6. System validates:
   - Code exists and is correct
   - Code not expired (< 24 hours)
   - Code not already redeemed
   - Code not revoked
7. If valid:
   - Link created
   - Success message shown
   - Parent can now view child's records
8. If invalid:
   - Error message with reason
   - Guidance to contact coach

---

## 🔄 Integration Points

### TypeScript API (`useClubData.ts`)

New functions added:

```typescript
// Admin functions
generateLinkingCode(studentId: string): Promise<string>
manualLinkParentStudent(parentId: string, studentId: string): Promise<boolean>
revokeLinkingCode(codeId: string): Promise<boolean>
getActiveLinkingCodes(studentId: string): Promise<CodeInfo[]>
removeParentStudentLink(parentId: string, studentId: string): Promise<boolean>

// Parent functions
redeemLinkingCode(code: string, parentId: string): Promise<RedemptionResult>
```

### Component Integration

#### Student Profile Page

```typescript
<StudentProfilePage
  student={student}
  profiles={profiles}
  parentLinks={parentLinks}
  onGenerateLinkingCode={data.generateLinkingCode}
  onManualLinkParentStudent={data.manualLinkParentStudent}
  onRevokeLinkingCode={data.revokeLinkingCode}
  onGetActiveLinkingCodes={data.getActiveLinkingCodes}
  // ... other props
/>
```

#### Parent View

```typescript
<ParentView
  profile={profile}
  onRedeemLinkingCode={data.redeemLinkingCode}
  // ... other props
/>
```

---

## 📋 Deployment Steps

### 1. Apply Database Migration

```bash
# Connect to your Supabase project
psql $DATABASE_URL

# Run the migration
\i database-migrations/002-parent-linking-codes.sql
```

**Expected output:**

- Tables created: `linking_codes`, `linking_audit`
- Indexes created: 8 total indexes
- Functions created: 7 total functions
- RLS policies created
- Grants applied

### 2. Verify Migration

```sql
-- Check tables exist
\dt linking_codes
\dt linking_audit

-- Check functions exist
\df generate_linking_code
\df redeem_linking_code

-- Check RLS is enabled
SELECT tablename, rowsecurity
FROM pg_tables
WHERE tablename IN ('linking_codes', 'linking_audit');
```

### 3. Deploy Frontend

```bash
# Build the application
npm run build

# Deploy to Firebase Hosting
firebase deploy --only hosting
```

### 4. Test End-to-End

#### Test Code Generation

1. Log in as coach/captain
2. Open any student profile
3. Click "Generate Linking Code"
4. Verify code format (XXXX-XXXX)
5. Copy code

#### Test Code Redemption

1. Log in as parent
2. Navigate to "My Children"
3. Click "Link New Child"
4. Enter code
5. Verify success message
6. Verify child now appears in parent view

#### Test Manual Link

1. Log in as coach/captain
2. Open student profile
3. Click "Manual Link"
4. Select parent from dropdown
5. Verify success

#### Test Revocation

1. Generate a code
2. Click "View Active Codes"
3. Click "Revoke" on the code
4. Try to redeem the code (should fail)

---

## 🎯 Testing Checklist

### Security Tests

- [ ] Non-staff cannot generate codes
- [ ] Non-staff cannot revoke codes
- [ ] Non-staff cannot manually link
- [ ] Parents can only redeem for themselves
- [ ] Parents cannot view codes table
- [ ] Expired codes cannot be redeemed
- [ ] Revoked codes cannot be redeemed
- [ ] Redeemed codes cannot be used again

### Functionality Tests

- [ ] Code generation creates audit entry
- [ ] Code redemption creates link
- [ ] Manual link creates audit entry
- [ ] Link removal works correctly
- [ ] Already-linked students show appropriate message
- [ ] Parent can view multiple children
- [ ] Parent "Link New Child" button appears
- [ ] Admin buttons appear in student profile

### UI Tests

- [ ] Code modal shows formatted code
- [ ] Copy buttons work
- [ ] Manual link filters linked parents
- [ ] Active codes list updates after revoke
- [ ] Parent redemption auto-formats input
- [ ] Error messages are clear
- [ ] Success messages appear

### Edge Cases

- [ ] Code with wrong format rejected
- [ ] Expired code rejected with clear message
- [ ] Already redeemed code handled gracefully
- [ ] Already linked child shows appropriate message
- [ ] Multiple simultaneous redemptions (race condition)
- [ ] Deleted student's codes handled
- [ ] Deleted parent's links cleaned up (CASCADE)

---

## 🛠️ Troubleshooting

### Code Generation Fails

**Symptom:** "Only coaches and captains can generate linking codes"

**Cause:** User doesn't have staff role

**Solution:**

```sql
-- Check user's role
SELECT role FROM profiles WHERE id = auth.uid();

-- Update if needed (admin only)
UPDATE profiles SET role = 'coach' WHERE id = 'user-uuid';
```

### Code Redemption Fails

**Symptom:** "Invalid or expired linking code"

**Possible Causes:**

1. Code entered incorrectly
2. Code expired (> 24 hours)
3. Code already redeemed
4. Code revoked

**Debug:**

```sql
-- Check code status (admin only)
SELECT
  created_at,
  expires_at,
  redeemed_at,
  is_revoked,
  expires_at < NOW() as is_expired
FROM linking_codes
WHERE code_hash = extensions.crypt('XXXX-XXXX', code_hash);
```

### Parent Can't See Child

**Symptom:** Child doesn't appear in parent's "My Children" list

**Possible Causes:**

1. Link not created in database
2. RLS policy blocking access

**Debug:**

```sql
-- Check if link exists
SELECT * FROM parent_students
WHERE parent_id = 'parent-uuid'
  AND student_id = 'student-uuid';

-- Test RLS policy
SET ROLE authenticated;
SET request.jwt.claims = '{"sub": "parent-uuid"}';
SELECT * FROM parent_students;
```

### Audit Trail Missing

**Symptom:** Actions not appearing in audit log

**Solution:**

```sql
-- Check audit entries
SELECT
  action,
  performed_at,
  metadata
FROM linking_audit
WHERE student_id = 'student-uuid'
ORDER BY performed_at DESC
LIMIT 10;
```

---

## 📊 Monitoring & Analytics

### Key Metrics to Track

#### Code Generation

```sql
-- Codes generated per week
SELECT
  DATE_TRUNC('week', created_at) as week,
  COUNT(*) as codes_generated
FROM linking_codes
GROUP BY week
ORDER BY week DESC;
```

#### Redemption Rate

```sql
-- Percentage of codes redeemed before expiration
SELECT
  COUNT(CASE WHEN redeemed_at IS NOT NULL THEN 1 END)::float /
    COUNT(*)::float * 100 as redemption_rate
FROM linking_codes
WHERE created_at > NOW() - INTERVAL '30 days';
```

#### Average Time to Redemption

```sql
-- Average time between generation and redemption
SELECT
  AVG(redeemed_at - created_at) as avg_redemption_time
FROM linking_codes
WHERE redeemed_at IS NOT NULL;
```

#### Failed Redemptions

```sql
-- Count of failed redemption attempts
SELECT
  COUNT(*) as failed_attempts
FROM linking_audit
WHERE action = 'redemption_failed'
  AND performed_at > NOW() - INTERVAL '7 days';
```

#### Active Parent Accounts

```sql
-- Parents with linked children
SELECT
  COUNT(DISTINCT parent_id) as active_parents
FROM parent_students;
```

---

## 🔄 Maintenance Tasks

### Schedule Code Cleanup (Recommended)

Using `pg_cron`:

```sql
-- Install pg_cron extension (if not installed)
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Schedule daily cleanup at 2 AM
SELECT cron.schedule(
  'cleanup-expired-codes',
  '0 2 * * *',
  'SELECT cleanup_expired_codes()'
);
```

### Manual Cleanup

```sql
-- Mark expired codes in audit trail
SELECT cleanup_expired_codes();

-- View cleanup results
SELECT
  COUNT(*) as expired_codes_marked
FROM linking_audit
WHERE action = 'code_expired'
  AND performed_at > NOW() - INTERVAL '1 day';
```

### Archive Old Audit Logs

```sql
-- Archive audit logs older than 1 year
CREATE TABLE linking_audit_archive AS
SELECT * FROM linking_audit
WHERE performed_at < NOW() - INTERVAL '1 year';

-- Delete archived records
DELETE FROM linking_audit
WHERE performed_at < NOW() - INTERVAL '1 year';
```

---

## 🎓 User Training

### For Coaches/Captains

**When to use Linking Codes:**

- Standard process for all parent-student linking
- Parent is remote (not physically present)
- Gives parents control over their account
- Provides audit trail

**When to use Manual Link:**

- Parent is physically present with coach
- Urgent situation requiring immediate access
- Parent having technical difficulties with code redemption

**Best Practices:**

1. Generate codes only when parent requests
2. Share via WhatsApp/SMS immediately
3. Never share codes publicly
4. Revoke unused codes if parent situation changes
5. Use manual link sparingly

### For Parents

**How to Link Your Child:**

1. Coach will send you an 8-character code (e.g., A3F7-9K2M)
2. Log in to ACK Web parent portal
3. Tap "My Children"
4. Tap "Link New Child"
5. Enter the code
6. Code works for 24 hours only

**Troubleshooting:**

- **"Invalid code"**: Double-check the code you entered
- **"Expired code"**: Code is older than 24 hours, ask coach for new code
- **"Already linked"**: This child is already in your account
- **Other issues**: Contact your coach

---

## 📄 Summary

### What Was Built

✅ **Database Layer**

- Two new tables (`linking_codes`, `linking_audit`)
- 7 secure RPC functions with RLS
- Complete audit trail system
- Automatic expiration handling

✅ **API Layer**

- 6 new TypeScript functions in `useClubData.ts`
- Type-safe interfaces
- Error handling

✅ **UI Layer**

- 4 new modal components
- Admin controls in student profile
- Parent redemption interface
- Toast notifications

✅ **Security**

- Bcrypt password hashing for codes
- Row-level security policies
- Server-side permission enforcement
- Race condition protection
- Complete audit trail

### Migration From Old System

The old system (`CreateParentLoginModal` with WhatsApp-based accounts) **continues to work**. This new linking code system is an **addition**, not a replacement.

**Both workflows are available:**

1. **Legacy:** "Create Parent Login" (WhatsApp number + password)
2. **New:** "Generate Linking Code" (secure code redemption)

Coaches can choose which method to use based on the situation.

---

## 🚀 Future Enhancements

### Potential Improvements

1. **Email Codes**: Email codes directly to parents
2. **SMS Integration**: Send codes via SMS automatically
3. **QR Codes**: Generate QR codes for in-person linking
4. **Bulk Code Generation**: Generate codes for multiple students
5. **Code Expiry Options**: Allow custom expiration times
6. **Link Approval**: Optional parent approval for manual links
7. **Dashboard Analytics**: Visual analytics for code usage
8. **Notification System**: Notify parents when linked

### Code Examples for Enhancements

#### Email Integration

```typescript
async function generateAndEmailCode(studentId: string, parentEmail: string) {
  const code = await generateLinkingCode(studentId);

  await sendEmail({
    to: parentEmail,
    subject: 'Your Child Linking Code',
    body: `Your linking code: ${code}\nExpires in 24 hours.`,
  });
}
```

#### QR Code Generation

```typescript
import QRCode from 'qrcode';

async function generateQRCode(code: string) {
  const qrDataURL = await QRCode.toDataURL(code);
  return qrDataURL;
}
```

---

## 📞 Support

For issues or questions:

1. Check troubleshooting section above
2. Review audit logs for specific cases
3. Test with sample data in development
4. Contact system administrator

---

**Implementation Date:** May 21, 2024  
**Migration File:** `database-migrations/002-parent-linking-codes.sql`  
**Version:** 1.0.0

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
# Read every calendar in the local user's classic Outlook profile, including synchronized accounts.
# Daybook is a reporting ledger, so it reads the last 31 days through the end of today. Today's later meetings
# are only offered in the entry form, for a day filled in before it is over.
$app = New-Object -ComObject Outlook.Application
$session = $app.GetNamespace('MAPI')
$from = [DateTime]::Today.AddDays(-31).ToString('g')
$to = [DateTime]::Today.AddDays(1).ToString('g')
$smtpTag = 'http://schemas.microsoft.com/mapi/proptag/0x39FE001E'
$rows = [Collections.Generic.List[object]]::new()
# One line per calendar found, so Daybook can list calendars that have no meetings yet or could not be read.
$calendars = [Collections.Generic.List[object]]::new()

function Get-Address($recipient) {
    $address = [string]$recipient.Address
    if ($address -match '@') { return $address.ToLower() }
    try { return ([string]$recipient.PropertyAccessor.GetProperty($smtpTag)).ToLower() } catch {}
    try { return ([string]$recipient.AddressEntry.GetExchangeUser().PrimarySmtpAddress).ToLower() } catch {}
    return ''
}

# Why an item is left out, or nothing when Daybook should offer it. Each item counts under its first reason.
function Get-LeftOut($item) {
    if (($item.MeetingStatus -band 4) -ne 0) { return 'cancelled' }
    if ($item.ResponseStatus -eq 4) { return 'declined' }
    if ($item.Sensitivity -ne 0) { return 'private' }
    if ($item.AllDayEvent) { return 'allDay' }
    if ($item.Start.Date -ne $item.End.Date) { return 'pastMidnight' }
    # Outlook holds an invitation as tentative until it is answered (5 is olResponseNotResponded). Those are offered.
    if ($item.BusyStatus -eq 1 -and $item.ResponseStatus -ne 5) { return 'tentative' }
    return ''
}

function Read-Folder($folder, $label, $left) {
    $items = $folder.Items
    $items.Sort('[Start]')
    $items.IncludeRecurrences = $true
    $window = $items.Restrict("[Start] >= '$from' AND [Start] < '$to'")
    $item = $window.GetFirst()
    while ($null -ne $item) {
        $reason = ''
        if ($item.Class -eq 26) { $reason = Get-LeftOut $item }
        if ($reason) { $left[$reason] = 1 + [int]$left[$reason] }
        elseif ($item.Class -eq 26) {
            $seriesId = [string]$item.GlobalAppointmentID
            if (!$seriesId) { $seriesId = [string]$item.EntryID }
            $key = 'outlook/' + $seriesId
            $series = ''
            if ($item.IsRecurring) {
                $series = $key
                $original = $item.StartUTC
                if ($item.RecurrenceState -eq 3) {
                    # PidLidExceptionReplaceTime identifies the original occurrence after a move.
                    try { $original = $item.PropertyAccessor.GetProperty('http://schemas.microsoft.com/mapi/id/{00062002-0000-0000-C000-000000000046}/82280040') } catch {}
                }
                $key = $key + '/' + $original.ToString('yyyyMMddTHHmmss')
            }
            $attendees = [Collections.Generic.List[object]]::new()
            foreach ($recipient in $item.Recipients) {
                if ($attendees.Count -ge 40) { break }
                # Rooms and equipment (3 is olResource) are not people.
                if ($recipient.Type -eq 3) { continue }
                $attendees.Add([ordered]@{ name = [string]$recipient.Name; email = (Get-Address $recipient) })
            }
            $rows.Add([ordered]@{ id = $key; series = $series; title = [string]$item.Subject
                date = $item.Start.ToString('yyyy-MM-dd'); start = $item.Start.ToString('HH:mm'); end = $item.End.ToString('HH:mm')
                location = [string]$item.Location; calendar = $label; attendees = $attendees.ToArray()
                unanswered = ($item.ResponseStatus -eq 5); away = ($item.BusyStatus -eq 3); free = ($item.BusyStatus -eq 0); source = 'Classic Outlook' })
        }
        $item = $window.GetNext()
    }
}

foreach ($store in $session.Stores) {
    # Each synchronized account's own calendar (9 is olFolderCalendar) and the calendars inside it.
    # Holiday and birthday calendars are not work.
    $name = [string]$store.DisplayName
    try { $calendar = $store.GetDefaultFolder(9) } catch { continue }
    $folders = @($calendar) + @($calendar.Folders | Where-Object { $_.DefaultItemType -eq 1 })
    foreach ($folder in $folders) {
        if ($folder.Name -match 'holidays|birthdays') { continue }
        $label = $name
        if ($folder.EntryID -ne $calendar.EntryID -or $folder.Name -ne 'Calendar') { $label = $name + ' / ' + $folder.Name }
        $before = $rows.Count
        $failed = $false
        $left = @{}
        try { Read-Folder $folder $label $left } catch { $failed = $true }
        $calendars.Add([ordered]@{ label = $label; meetings = $rows.Count - $before; failed = $failed; left = $left })
    }
}
ConvertTo-Json -InputObject ([ordered]@{ events = $rows.ToArray(); calendars = $calendars.ToArray() }) -Depth 6 -Compress

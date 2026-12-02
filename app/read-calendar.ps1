$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
# Read the default calendar in the local user's classic Outlook profile.
$app = New-Object -ComObject Outlook.Application
$session = $app.GetNamespace('MAPI')
$folder = $session.GetDefaultFolder(9)
$items = $folder.Items
$items.Sort('[Start]')
$items.IncludeRecurrences = $true
$from = [DateTime]::Today.AddDays(-7).ToString('g')
$to = [DateTime]::Today.AddDays(8).ToString('g')
$window = $items.Restrict("[Start] >= '$from' AND [Start] < '$to'")
$rows = [Collections.Generic.List[object]]::new()
$item = $window.GetFirst()
while ($null -ne $item) {
    if ($item.Class -eq 26 -and !$item.AllDayEvent -and $item.Sensitivity -eq 0 -and
        ($item.MeetingStatus -band 4) -eq 0 -and $item.ResponseStatus -ne 4 -and
        $item.BusyStatus -in @(2, 4) -and $item.Start.Date -eq $item.End.Date -and $item.End -gt $item.Start) {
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
        $rows.Add([ordered]@{ id=$key; series=$series; title=[string]$item.Subject; date=$item.Start.ToString('yyyy-MM-dd')
            start=$item.Start.ToString('HH:mm'); end=$item.End.ToString('HH:mm'); source='Classic Outlook' })
    }
    $item = $window.GetNext()
}
ConvertTo-Json -InputObject $rows.ToArray() -Depth 3 -Compress

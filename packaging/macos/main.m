#import <Cocoa/Cocoa.h>

int main(int argc, const char *argv[]) {
    @autoreleasepool {
        NSURL *bundle = [[NSBundle mainBundle] bundleURL];
        NSTask *task = [[NSTask alloc] init];
        task.executableURL = [bundle URLByAppendingPathComponent:@"Contents/Helpers/node"];
        NSString *script = [[bundle URLByAppendingPathComponent:@"Contents/Resources/app/open.js"] path];
        BOOL check = argc > 1 && strcmp(argv[1], "--check") == 0;
        task.arguments = check ? @[script, @"--check"] : @[script];
        NSPipe *errors = [NSPipe pipe];
        task.standardError = errors;
        NSError *error = nil;
        if ([task launchAndReturnError:&error]) {
            [task waitUntilExit];
            if (task.terminationStatus == 0) return 0;
        }
        NSString *message = error.localizedDescription;
        if (!message) {
            NSData *output = [[errors fileHandleForReading] readDataToEndOfFile];
            message = [[NSString alloc] initWithData:output encoding:NSUTF8StringEncoding];
        }
        if (check) fprintf(stderr, "%s\n", message.UTF8String);
        else {
            [NSApplication sharedApplication];
            NSAlert *alert = [[NSAlert alloc] init];
            alert.messageText = @"Daybook could not open";
            alert.informativeText = message ?: @"Open the complete Daybook application and try again.";
            [alert runModal];
        }
        return 1;
    }
}

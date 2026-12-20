<?php

namespace App\Services;

/**
 * Minimal pure-PHP PDF 1.4 generator for receipts and routine exports.
 * Requires zero external Composer packages.
 */
class SimplePdfService
{
    /**
     * Escape text for PDF literal strings using Latin-1/ASCII safe characters.
     */
    private static function escape(string $text): string
    {
        $converted = @iconv('UTF-8', 'Windows-1252//TRANSLIT//IGNORE', $text);
        $safe = $converted !== false ? $converted : preg_replace('/[^\x20-\x7E]/', ' ', $text);

        return str_replace(['\\', '(', ')', "\r", "\n"], ['\\\\', '\\(', '\\)', ' ', ' '], (string) $safe);
    }

    /**
     * Build a single-page PDF document from positioned drawing instructions.
     *
     * @param  array<int, string>  $lines  Each line is ['text' => ..., 'size' => ..., 'bold' => bool, 'x' => ..., 'y' => ..., 'color' => [r,g,b]]
     * @param  bool  $landscape
     */
    public static function build(array $lines, bool $landscape = false, array $rects = []): string
    {
        $width = $landscape ? 842 : 595;
        $height = $landscape ? 595 : 842;

        $stream = '';

        foreach ($rects as $rect) {
            [$r, $g, $b] = $rect['fill'] ?? [0.95, 0.96, 0.98];
            $stream .= sprintf("%.3F %.3F %.3F rg\n", $r, $g, $b);
            $stream .= sprintf("%.2F %.2F %.2F %.2F re f\n", $rect['x'], $rect['y'], $rect['w'], $rect['h']);
            if (isset($rect['stroke'])) {
                [$sr, $sg, $sb] = $rect['stroke'];
                $stream .= sprintf("%.3F %.3F %.3F RG 0.5 w\n", $sr, $sg, $sb);
                $stream .= sprintf("%.2F %.2F %.2F %.2F re S\n", $rect['x'], $rect['y'], $rect['w'], $rect['h']);
            }
        }

        foreach ($lines as $item) {
            $font = ! empty($item['bold']) ? '/F2' : '/F1';
            $size = $item['size'] ?? 11;
            $x = $item['x'] ?? 48;
            $y = $item['y'] ?? 780;
            [$r, $g, $b] = $item['color'] ?? [0.1, 0.12, 0.16];
            $text = self::escape((string) ($item['text'] ?? ''));

            $stream .= sprintf("BT %s %.2F Tf %.3F %.3F %.3F rg %.2F %.2F Td (%s) Tj ET\n", $font, $size, $r, $g, $b, $x, $y, $text);
        }

        $objects = [];
        $objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
        $objects[2] = '<< /Type /Pages /Kids [3 0 R] /Count 1 >>';
        $objects[3] = sprintf(
            '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 %d %d] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
            $width,
            $height
        );
        $objects[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
        $objects[5] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>';
        $objects[6] = sprintf("<< /Length %d >>\nstream\n%s\nendstream", strlen($stream), $stream);

        $pdf = "%PDF-1.4\n";
        $offsets = [];

        foreach ($objects as $num => $content) {
            $offsets[$num] = strlen($pdf);
            $pdf .= "{$num} 0 obj\n{$content}\nendobj\n";
        }

        $xrefOffset = strlen($pdf);
        $count = count($objects) + 1;
        $pdf .= "xref\n0 {$count}\n";
        $pdf .= "0000000000 65535 f \n";
        for ($i = 1; $i <= count($objects); $i++) {
            $pdf .= sprintf("%010d 00000 n \n", $offsets[$i]);
        }

        $pdf .= "trailer\n<< /Size {$count} /Root 1 0 R >>\nstartxref\n{$xrefOffset}\n%%EOF";

        return $pdf;
    }

    /**
     * Generate a clean donation receipt PDF.
     */
    public static function donationReceipt(array $data): string
    {
        $rects = [
            ['x' => 0, 'y' => 740, 'w' => 595, 'h' => 102, 'fill' => [0.12, 0.25, 0.56]],
            ['x' => 0, 'y' => 736, 'w' => 595, 'h' => 4, 'fill' => [0.85, 0.65, 0.13]],
            ['x' => 48, 'y' => 515, 'w' => 499, 'h' => 170, 'fill' => [0.97, 0.98, 1.0], 'stroke' => [0.82, 0.86, 0.92]],
            ['x' => 48, 'y' => 430, 'w' => 499, 'h' => 58, 'fill' => [0.92, 0.97, 0.93], 'stroke' => [0.65, 0.82, 0.68]],
            ['x' => 48, 'y' => 160, 'w' => 499, 'h' => 70, 'fill' => [1.0, 0.98, 0.92], 'stroke' => [0.9, 0.8, 0.5]],
        ];

        $lines = [
            ['text' => 'CampusConnect', 'size' => 24, 'bold' => true, 'x' => 48, 'y' => 792, 'color' => [1, 1, 1]],
            ['text' => 'Crowdfunding & Charity Hub - bKash Donation Receipt', 'size' => 11, 'bold' => false, 'x' => 48, 'y' => 770, 'color' => [0.85, 0.9, 1]],
            ['text' => 'RECEIPT REF: '.($data['receipt_reference'] ?? $data['transaction_id'] ?? ''), 'size' => 10, 'bold' => true, 'x' => 48, 'y' => 705, 'color' => [0.25, 0.3, 0.4]],
            ['text' => 'ISSUED: '.($data['payment_date'] ?? ''), 'size' => 10, 'bold' => false, 'x' => 375, 'y' => 705, 'color' => [0.35, 0.4, 0.48]],

            ['text' => 'DONATION DETAILS', 'size' => 11, 'bold' => true, 'x' => 64, 'y' => 662, 'color' => [0.12, 0.25, 0.56]],
            ['text' => 'Campaign: '.mb_strimwidth((string) ($data['campaign_title'] ?? ''), 0, 62, '...'), 'size' => 11, 'bold' => true, 'x' => 64, 'y' => 634],
            ['text' => 'Organizer: '.($data['organizer'] ?? ''), 'size' => 10, 'bold' => false, 'x' => 64, 'y' => 612],
            ['text' => 'Donor Name: '.($data['donor_name'] ?? ''), 'size' => 10, 'bold' => false, 'x' => 64, 'y' => 590],
            ['text' => 'Student ID: '.($data['student_id'] ?? ''), 'size' => 10, 'bold' => false, 'x' => 64, 'y' => 568],
            ['text' => 'Transaction ID: '.($data['transaction_id'] ?? ''), 'size' => 10, 'bold' => false, 'x' => 64, 'y' => 546],
            ['text' => 'Gateway: '.($data['gateway'] ?? 'bKash'), 'size' => 10, 'bold' => false, 'x' => 310, 'y' => 546],
            ['text' => 'Payment Method: '.($data['card_type'] ?? 'bKash'), 'size' => 10, 'bold' => false, 'x' => 64, 'y' => 528],

            ['text' => 'AMOUNT CONTRIBUTED', 'size' => 10, 'bold' => true, 'x' => 64, 'y' => 464, 'color' => [0.12, 0.48, 0.22]],
            ['text' => 'BDT '.number_format((float) ($data['amount'] ?? 0), 2), 'size' => 20, 'bold' => true, 'x' => 64, 'y' => 440, 'color' => [0.1, 0.38, 0.18]],
            ['text' => 'STATUS: SUCCESSFUL', 'size' => 11, 'bold' => true, 'x' => 405, 'y' => 452, 'color' => [0.12, 0.48, 0.22]],

            ['text' => 'Thank you for supporting the CampusConnect community!', 'size' => 12, 'bold' => true, 'x' => 48, 'y' => 380, 'color' => [0.12, 0.25, 0.56]],
            ['text' => 'This receipt confirms your bKash donation was recorded on the server.', 'size' => 10, 'bold' => false, 'x' => 48, 'y' => 360, 'color' => [0.3, 0.35, 0.42]],

            ['text' => 'OFFICIAL DONATION RECEIPT', 'size' => 10, 'bold' => true, 'x' => 64, 'y' => 208, 'color' => [0.55, 0.38, 0.05]],
            ['text' => 'This receipt was issued by CampusConnect Crowdfunding & Charity Hub.', 'size' => 9, 'bold' => false, 'x' => 64, 'y' => 190, 'color' => [0.45, 0.32, 0.08]],
            ['text' => 'Thank you for supporting verified student and campus initiatives.', 'size' => 9, 'bold' => false, 'x' => 64, 'y' => 176, 'color' => [0.45, 0.32, 0.08]],

            ['text' => 'Generated automatically by CampusConnect - Keep this receipt for your records.', 'size' => 8, 'bold' => false, 'x' => 48, 'y' => 52, 'color' => [0.5, 0.55, 0.6]],
        ];

        return self::build($lines, false, $rects);
    }

    /**
     * Generate a clean landscape weekly routine PDF export.
     */
    public static function routineTimetable(string $studentName, string $studentId, string $routineName, string $semester, array $items, float $totalCredits): string
    {
        $days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'];
        $slots = ['08:00-09:30', '09:30-11:00', '11:00-12:30', '12:30-14:00', '14:00-15:30', '15:30-17:00'];

        $rects = [
            ['x' => 0, 'y' => 525, 'w' => 842, 'h' => 70, 'fill' => [0.12, 0.25, 0.56]],
            ['x' => 0, 'y' => 522, 'w' => 842, 'h' => 3, 'fill' => [0.85, 0.65, 0.13]],
        ];

        $lines = [
            ['text' => 'CampusConnect - Preferred Course Routine', 'size' => 18, 'bold' => true, 'x' => 36, 'y' => 560, 'color' => [1, 1, 1]],
            ['text' => sprintf('%s | %s (%s) | Semester: %s | Total Credits: %.1f', $routineName, $studentName, $studentId, $semester, $totalCredits), 'size' => 10, 'bold' => false, 'x' => 36, 'y' => 538, 'color' => [0.88, 0.92, 1]],
        ];

        $startX = 36;
        $timeColW = 92;
        $dayColW = 135;
        $headerY = 486;
        $rowH = 56;

        $rects[] = ['x' => $startX, 'y' => $headerY, 'w' => $timeColW, 'h' => 24, 'fill' => [0.9, 0.92, 0.96], 'stroke' => [0.75, 0.78, 0.85]];
        $lines[] = ['text' => 'Time Slot', 'size' => 9, 'bold' => true, 'x' => $startX + 12, 'y' => $headerY + 8];

        foreach ($days as $di => $day) {
            $x = $startX + $timeColW + $di * $dayColW;
            $rects[] = ['x' => $x, 'y' => $headerY, 'w' => $dayColW, 'h' => 24, 'fill' => [0.9, 0.92, 0.96], 'stroke' => [0.75, 0.78, 0.85]];
            $lines[] = ['text' => $day, 'size' => 9, 'bold' => true, 'x' => $x + 12, 'y' => $headerY + 8];
        }

        // Index schedule cells by day + normalized start time
        $cellMap = [];
        foreach ($items as $item) {
            foreach ($item['schedules'] ?? [] as $sched) {
                $d = $sched['day_of_week'];
                $sTime = substr((string) $sched['start_time'], 0, 5);
                $eTime = substr((string) $sched['end_time'], 0, 5);
                $key = "{$d}|{$sTime}-{$eTime}";
                $cellMap[$key] = sprintf('%s [%s]', $item['course_code'], $item['section_code']);
                $cellMap[$key.'_room'] = sprintf('%s (%s)', $sched['room'] ?? 'TBA', $item['credits'].' cr');
            }
        }

        foreach ($slots as $si => $slot) {
            $y = $headerY - ($si + 1) * $rowH;
            $rects[] = ['x' => $startX, 'y' => $y, 'w' => $timeColW, 'h' => $rowH, 'fill' => [0.97, 0.98, 0.99], 'stroke' => [0.82, 0.85, 0.9]];
            $lines[] = ['text' => $slot, 'size' => 8.5, 'bold' => true, 'x' => $startX + 10, 'y' => $y + 24, 'color' => [0.25, 0.3, 0.4]];

            foreach ($days as $di => $day) {
                $x = $startX + $timeColW + $di * $dayColW;
                $exactKey = "{$day}|{$slot}";
                $matchedText = $cellMap[$exactKey] ?? null;
                $matchedRoom = $cellMap[$exactKey.'_room'] ?? null;

                if (! $matchedText) {
                    // Fallback match by start hour
                    $slotStart = substr($slot, 0, 5);
                    foreach ($cellMap as $k => $v) {
                        if (! str_ends_with($k, '_room') && str_starts_with($k, "{$day}|{$slotStart}")) {
                            $matchedText = $v;
                            $matchedRoom = $cellMap[$k.'_room'] ?? '';
                            break;
                        }
                    }
                }

                $fill = $matchedText ? [0.9, 0.94, 1.0] : [1, 1, 1];
                $rects[] = ['x' => $x, 'y' => $y, 'w' => $dayColW, 'h' => $rowH, 'fill' => $fill, 'stroke' => [0.82, 0.85, 0.9]];

                if ($matchedText) {
                    $lines[] = ['text' => $matchedText, 'size' => 9, 'bold' => true, 'x' => $x + 8, 'y' => $y + 32, 'color' => [0.12, 0.25, 0.56]];
                    $lines[] = ['text' => (string) $matchedRoom, 'size' => 8, 'bold' => false, 'x' => $x + 8, 'y' => $y + 18, 'color' => [0.3, 0.35, 0.45]];
                }
            }
        }

        // Course list below grid
        $summaryY = $headerY - count($slots) * $rowH - 22;
        $lines[] = ['text' => 'Selected Courses:', 'size' => 10, 'bold' => true, 'x' => 36, 'y' => $summaryY, 'color' => [0.12, 0.25, 0.56]];
        $listLine = implode('   |   ', array_map(
            fn ($i) => "{$i['course_code']} ({$i['section_code']}, {$i['credits']}cr)",
            $items
        ));
        $lines[] = ['text' => mb_strimwidth($listLine ?: 'No courses selected.', 0, 145, '...'), 'size' => 9, 'bold' => false, 'x' => 36, 'y' => $summaryY - 16, 'color' => [0.25, 0.3, 0.38]];

        $lines[] = ['text' => 'Note: Saving or exporting a routine does NOT constitute official university course registration.', 'size' => 8.5, 'bold' => true, 'x' => 36, 'y' => 28, 'color' => [0.55, 0.35, 0.08]];

        return self::build($lines, true, $rects);
    }
}

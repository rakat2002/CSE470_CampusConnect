<?php

namespace App\Services;

/**
 * Pure-PHP text extractor for TXT and basic text-based PDF uploads.
 */
class DocumentTextExtractor
{
    public static function extract(string $absolutePath, string $extension): string
    {
        $ext = strtolower($extension);

        if ($ext === 'txt') {
            $content = @file_get_contents($absolutePath);

            return self::normalizeWhitespace((string) $content);
        }

        if ($ext === 'pdf') {
            return self::extractPdfText($absolutePath);
        }

        return '';
    }

    private static function extractPdfText(string $path): string
    {
        $raw = @file_get_contents($path);
        if (! $raw) {
            return '';
        }

        $chunks = [];

        // Extract FlateDecode streams as well as uncompressed text objects
        if (preg_match_all('/stream\r?\n(.*?)\r?\nendstream/s', $raw, $matches)) {
            foreach ($matches[1] as $streamData) {
                $decoded = @gzuncompress($streamData);
                if ($decoded === false) {
                    $decoded = $streamData;
                }
                $extracted = self::parsePdfTextOperators($decoded);
                if ($extracted !== '') {
                    $chunks[] = $extracted;
                }
            }
        }

        if (empty($chunks)) {
            $fallback = self::parsePdfTextOperators($raw);
            if ($fallback !== '') {
                $chunks[] = $fallback;
            }
        }

        return self::normalizeWhitespace(implode("\n", $chunks));
    }

    private static function parsePdfTextOperators(string $data): string
    {
        $texts = [];

        // Match simple literal strings in Tj / TJ operators
        if (preg_match_all('/\(([^()]*)\)\s*Tj/s', $data, $tj)) {
            foreach ($tj[1] as $t) {
                $texts[] = self::unescapePdfString($t);
            }
        }

        if (preg_match_all('/\[(.*?)\]\s*TJ/s', $data, $tja)) {
            foreach ($tja[1] as $arr) {
                if (preg_match_all('/\(([^()]*)\)/s', $arr, $parts)) {
                    $texts[] = implode('', array_map([self::class, 'unescapePdfString'], $parts[1]));
                }
            }
        }

        return implode(' ', $texts);
    }

    private static function unescapePdfString(string $str): string
    {
        return str_replace(['\\(', '\\)', '\\\\', '\\n', '\\r', '\\t'], ['(', ')', '\\', "\n", ' ', ' '], $str);
    }

    private static function normalizeWhitespace(string $text): string
    {
        $clean = str_replace("\r\n", "\n", $text);
        $clean = preg_replace('/[ \t]+/', ' ', $clean);
        $clean = preg_replace('/\n{3,}/', "\n\n", (string) $clean);

        return trim((string) $clean);
    }
}

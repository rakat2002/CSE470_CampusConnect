<?php

namespace Database\Seeders;

use App\Models\ChatbotDocument;
use App\Models\ChatbotSetting;
use App\Models\User;
use Illuminate\Database\Seeder;

class ChatbotDemoSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::where('role', 'admin')->first() ?? User::first();
        if (! $admin) {
            return;
        }

        ChatbotSetting::setValue('daily_question_limit', ChatbotSetting::getValue('daily_question_limit', '20'));
        ChatbotSetting::setValue('gemini_model', ChatbotSetting::getValue('gemini_model', 'gemini-3.5-flash-lite'));
        ChatbotSetting::setValue('enabled', ChatbotSetting::getValue('enabled', '1'));

        $docs = [
            [
                'title' => 'Course Registration & Advising Policy',
                'category' => 'Registration Procedures',
                'text' => "Course Registration Procedures:\nStudents must complete advising with their assigned department advisor before official registration. Standard undergraduate credit load is minimum 9 credits and maximum 18 credits per semester.\n\nAdd/Drop Period:\nStudents may add or drop courses during the first 7 days of the semester without academic penalty. After the add/drop deadline, course withdrawal results in a 'W' grade on the transcript.\n\nবাংলা সারসংক্ষেপ:\nকোর্স রেজিস্ট্রেশনের আগে অবশ্যই অ্যাডভাইজারের সাথে পরামর্শ করতে হবে। প্রতি সেমিস্টারে ন্যূনতম ৯ ক্রেডিট এবং সর্বোচ্চ ১৮ ক্রেডিট নেওয়া যাবে। সেমিস্টারের প্রথম ৭ দিনের মধ্যে কোর্স অ্যাড বা ড্রপ করা যায়।",
            ],
            [
                'title' => 'CSE Core Course Prerequisites Guide',
                'category' => 'Course Prerequisites',
                'text' => "Key CSE Course Prerequisites:\n- CSE220 (Data Structures) requires CSE111 (Programming Language II).\n- CSE221 (Algorithms) requires CSE220 (Data Structures).\n- CSE370 (Database Systems) requires CSE220 (Data Structures).\n- CSE330 (Numerical Methods) requires MAT120 (Calculus II).\n- CSE470 (Software Engineering) requires CSE370 (Database Systems) or senior standing.\n- CSE421 (Computer Networks) requires CSE221 (Algorithms).\n\nStudents who have not completed prerequisite courses cannot enroll in the dependent course without formal department chair waiver.",
            ],
            [
                'title' => 'Examination Guidelines & Grading Policy',
                'category' => 'Examination Guidelines',
                'text' => "Examination Guidelines:\nStudents must carry their valid University Student ID card to all midterm and final examinations. Electronic devices including smartwatches and mobile phones must be switched off and placed outside the desk area.\n\nAttendance Requirement:\nMinimum 75% class attendance is mandatory to sit for the final examination. Makeup examinations are permitted only for documented medical emergencies submitted within 72 hours to the Controller of Examinations.",
            ],
            [
                'title' => 'Campus Library, Labs & Facilities Directory',
                'category' => 'University Facilities',
                'text' => "Central Library Hours:\nSunday to Thursday: 8:00 AM to 9:00 PM. Saturday: 10:00 AM to 6:00 PM. Closed on Fridays and public holidays.\n\nComputer Labs & Study Zones:\nAcademic Building 2 houses 6 general-purpose computing labs (Rooms 201–206) open to students outside scheduled class slots. Check the Find a Free Classroom module for live room availability.\n\nStudent Cafeteria & Medical Center:\nThe central cafeteria operates from 7:30 AM to 7:00 PM. The Medical Center is located on the Ground Floor of Admin Block with a duty doctor available daily.",
            ],
            [
                'title' => 'Student Clubs & Extracurricular Activities',
                'category' => 'Club Activities',
                'text' => "Official Student Clubs:\nStudents can join active campus societies including Campus Computer Club (hackathons, workshops, competitive programming), Student Welfare Society (charity drives and medical aid), Robotics Club, Debate Club, and Cultural Club.\n\nClub Representatives are appointed by the University Admin and can submit official news to the Weekly Newsletter, create official Memory Gallery albums, and launch approved Club Initiative crowdfunding campaigns.",
            ],
        ];

        foreach ($docs as $doc) {
            ChatbotDocument::firstOrCreate(
                ['title' => $doc['title']],
                [
                    'uploaded_by' => $admin->id,
                    'approved_by' => $admin->id,
                    'category' => $doc['category'],
                    'original_filename' => str($doc['title'])->slug().'.txt',
                    'file_type' => 'txt',
                    'extracted_text' => $doc['text'],
                    'status' => 'approved',
                    'is_active' => true,
                    'approved_at' => now(),
                ]
            );
        }
    }
}

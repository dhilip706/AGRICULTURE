DROP TABLE IF EXISTS public.animal_detections CASCADE;
DELETE FROM public.system_status WHERE component IN ('esp32_cam', 'opencv_camera');
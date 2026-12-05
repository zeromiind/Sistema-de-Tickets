-- ============================================================================
-- Datos de prueba: 20 tickets realistas para probar Gráficos, Historial y Filtros
-- Ejecutar en Supabase -> SQL Editor.
-- ============================================================================

DO $$
DECLARE
    v_creator_id UUID;
    v_tech_ids UUID[];
    v_tech_count INT;
    v_now TIMESTAMPTZ := NOW();
BEGIN
    -- Tomar un usuario con rol 'user' (o el admin si aún no hay usuarios 'user')
    SELECT id INTO v_creator_id
    FROM public.profiles
    WHERE role = 'user'
    ORDER BY created_at ASC
    LIMIT 1;

    IF v_creator_id IS NULL THEN
        SELECT id INTO v_creator_id
        FROM public.profiles
        ORDER BY created_at ASC
        LIMIT 1;
    END IF;

    IF v_creator_id IS NULL THEN
        RAISE EXCEPTION 'No hay perfiles en public.profiles. Crea al menos el Admin primero.';
    END IF;

    -- Obtener todos los técnicos disponibles para repartir asignaciones
    SELECT ARRAY_AGG(id ORDER BY created_at ASC) INTO v_tech_ids
    FROM public.profiles
    WHERE role = 'technician';

    v_tech_count := COALESCE(array_length(v_tech_ids, 1), 0);

    INSERT INTO public.tickets (
        title, description, category_id, status, priority,
        created_by, assigned_to, solution, created_at, updated_at, closed_at
    )
    VALUES
    -- 12 Cerrados (para poblar Historial, Tendencia, Tasa de Resolución y Tiempo Promedio)
    (
        'Impresora térmica no imprime recibos',
        'Al intentar facturar en caja el papel sale en blanco.',
        (SELECT id FROM public.categories WHERE name = 'Boletería 1' LIMIT 1),
        'closed', 'high', v_creator_id,
        CASE WHEN v_tech_count > 0 THEN v_tech_ids[1 + (0 % v_tech_count)] ELSE NULL END,
        'Se reemplazó el rollo térmico colocado al revés y se limpió el cabezal.',
        v_now - INTERVAL '13 days', v_now - INTERVAL '13 days' + INTERVAL '2 hours', v_now - INTERVAL '13 days' + INTERVAL '2 hours'
    ),
    (
        'Falla en escáner intraoral',
        'El software no reconoce el puerto USB del escáner.',
        (SELECT id FROM public.categories WHERE name = 'Odontología 1' LIMIT 1),
        'closed', 'urgent', v_creator_id,
        CASE WHEN v_tech_count > 0 THEN v_tech_ids[1 + (1 % v_tech_count)] ELSE NULL END,
        'Se reinstaló el controlador del fabricante y se cambió de puerto USB.',
        v_now - INTERVAL '12 days', v_now - INTERVAL '12 days' + INTERVAL '4 hours', v_now - INTERVAL '12 days' + INTERVAL '4 hours'
    ),
    (
        'Sistema de turnos congelado',
        'La pantalla de llamados quedó bloqueada en el turno A-14.',
        (SELECT id FROM public.categories WHERE name = 'Ventanilla 1' LIMIT 1),
        'closed', 'urgent', v_creator_id,
        CASE WHEN v_tech_count > 0 THEN v_tech_ids[1 + (0 % v_tech_count)] ELSE NULL END,
        'Se reinició el servicio local de colas y se actualizó la sesión del navegador.',
        v_now - INTERVAL '11 days', v_now - INTERVAL '11 days' + INTERVAL '1 hour', v_now - INTERVAL '11 days' + INTERVAL '1 hour'
    ),
    (
        'Sin acceso a carpeta compartida de resultados',
        'Aparece error de credenciales de red al abrir PDFs de pacientes.',
        (SELECT id FROM public.categories WHERE name = 'Laboratorio 1' LIMIT 1),
        'closed', 'medium', v_creator_id,
        CASE WHEN v_tech_count > 0 THEN v_tech_ids[1 + (1 % v_tech_count)] ELSE NULL END,
        'Se volvió a mapear la unidad de red con las credenciales vigentes.',
        v_now - INTERVAL '10 days', v_now - INTERVAL '10 days' + INTERVAL '6 hours', v_now - INTERVAL '10 days' + INTERVAL '6 hours'
    ),
    (
        'Monitor secundario parpadea',
        'El monitor de signos vitales pierde señal intermitentemente.',
        (SELECT id FROM public.categories WHERE name = 'Emergencias 1' LIMIT 1),
        'closed', 'high', v_creator_id,
        CASE WHEN v_tech_count > 0 THEN v_tech_ids[1 + (0 % v_tech_count)] ELSE NULL END,
        'Se sustituyó el cable HDMI defectuoso por uno nuevo certificado.',
        v_now - INTERVAL '9 days', v_now - INTERVAL '9 days' + INTERVAL '3 hours', v_now - INTERVAL '9 days' + INTERVAL '3 hours'
    ),
    (
        'Teclado con teclas trabadas',
        'La tecla Enter no responde correctamente al registrar ingresos.',
        (SELECT id FROM public.categories WHERE name = 'Emergencias 2' LIMIT 1),
        'closed', 'low', v_creator_id,
        CASE WHEN v_tech_count > 0 THEN v_tech_ids[1 + (1 % v_tech_count)] ELSE NULL END,
        'Se realizó cambio por teclado nuevo de repuesto.',
        v_now - INTERVAL '8 days', v_now - INTERVAL '7 days', v_now - INTERVAL '7 days'
    ),
    (
        'Lector de código de barras no pita',
        'Al escanear órdenes médicas no envía el código al sistema.',
        (SELECT id FROM public.categories WHERE name = 'Laboratorio 1' LIMIT 1),
        'closed', 'medium', v_creator_id,
        CASE WHEN v_tech_count > 0 THEN v_tech_ids[1 + (0 % v_tech_count)] ELSE NULL END,
        'Se escaneó el código de configuración para restaurar modo USB HID.',
        v_now - INTERVAL '6 days', v_now - INTERVAL '6 days' + INTERVAL '5 hours', v_now - INTERVAL '6 days' + INTERVAL '5 hours'
    ),
    (
        'Lentitud extrema en PC de recepción',
        'Tarda más de 2 minutos en abrir el módulo de citas.',
        (SELECT id FROM public.categories WHERE name = 'Odontología 2' LIMIT 1),
        'closed', 'medium', v_creator_id,
        CASE WHEN v_tech_count > 0 THEN v_tech_ids[1 + (1 % v_tech_count)] ELSE NULL END,
        'Se liberó espacio en disco temporal y se deshabilitaron programas en segundo plano.',
        v_now - INTERVAL '5 days', v_now - INTERVAL '4 days', v_now - INTERVAL '4 days'
    ),
    (
        'Sin conexión a internet en módulo 2',
        'El ícono de red muestra sin acceso desde primera hora.',
        (SELECT id FROM public.categories WHERE name = 'Ventanilla 1' LIMIT 1),
        'closed', 'high', v_creator_id,
        CASE WHEN v_tech_count > 0 THEN v_tech_ids[1 + (0 % v_tech_count)] ELSE NULL END,
        'Se reponchó el conector RJ45 en la toma de pared.',
        v_now - INTERVAL '4 days', v_now - INTERVAL '4 days' + INTERVAL '2 hours', v_now - INTERVAL '4 days' + INTERVAL '2 hours'
    ),
    (
        'Error al exportar reporte diario',
        'El sistema arroja tiempo de espera agotado al cerrar caja.',
        (SELECT id FROM public.categories WHERE name = 'Boletería 1' LIMIT 1),
        'closed', 'high', v_creator_id,
        CASE WHEN v_tech_count > 0 THEN v_tech_ids[1 + (1 % v_tech_count)] ELSE NULL END,
        'Se limpió caché del navegador y se reintentó el cierre correctamente.',
        v_now - INTERVAL '3 days', v_now - INTERVAL '3 days' + INTERVAL '3 hours', v_now - INTERVAL '3 days' + INTERVAL '3 hours'
    ),
    (
        'Audio bajo en intercomunicador',
        'No se escucha claramente al paciente desde la cabina.',
        (SELECT id FROM public.categories WHERE name = 'Ventanilla 1' LIMIT 1),
        'closed', 'low', v_creator_id,
        CASE WHEN v_tech_count > 0 THEN v_tech_ids[1 + (0 % v_tech_count)] ELSE NULL END,
        'Se ajustó la ganancia del micrófono y se limpió el filtro.',
        v_now - INTERVAL '2 days', v_now - INTERVAL '2 days' + INTERVAL '1 hour', v_now - INTERVAL '2 days' + INTERVAL '1 hour'
    ),
    (
        'Actualización pendiente de visor DICOM',
        'Las radiografías tardan en renderizar en pantalla.',
        (SELECT id FROM public.categories WHERE name = 'Odontología 1' LIMIT 1),
        'closed', 'medium', v_creator_id,
        CASE WHEN v_tech_count > 0 THEN v_tech_ids[1 + (1 % v_tech_count)] ELSE NULL END,
        'Se actualizó el visor a la versión 4.2 y se habilitó aceleración por hardware.',
        v_now - INTERVAL '1 day', v_now - INTERVAL '1 day' + INTERVAL '4 hours', v_now - INTERVAL '1 day' + INTERVAL '4 hours'
    ),

    -- 4 En Progreso
    (
        'Fallo intermitente en impresora de etiquetas',
        'Cada 10 muestras salta una etiqueta en blanco.',
        (SELECT id FROM public.categories WHERE name = 'Laboratorio 1' LIMIT 1),
        'in_progress', 'high', v_creator_id,
        CASE WHEN v_tech_count > 0 THEN v_tech_ids[1 + (0 % v_tech_count)] ELSE NULL END,
        NULL, v_now - INTERVAL '2 days', v_now - INTERVAL '1 day', NULL
    ),
    (
        'Cámara de rayos X no sincroniza fecha',
        'Las capturas se guardan con fecha del año 2020.',
        (SELECT id FROM public.categories WHERE name = 'Odontología 2' LIMIT 1),
        'in_progress', 'medium', v_creator_id,
        CASE WHEN v_tech_count > 0 THEN v_tech_ids[1 + (1 % v_tech_count)] ELSE NULL END,
        NULL, v_now - INTERVAL '1 day', v_now - INTERVAL '12 hours', NULL
    ),
    (
        'UPS emite pitido constante',
        'El respaldo eléctrico de la estación principal pita cada 30 segundos.',
        (SELECT id FROM public.categories WHERE name = 'Emergencias 1' LIMIT 1),
        'in_progress', 'urgent', v_creator_id,
        CASE WHEN v_tech_count > 0 THEN v_tech_ids[1 + (0 % v_tech_count)] ELSE NULL END,
        NULL, v_now - INTERVAL '10 hours', v_now - INTERVAL '6 hours', NULL
    ),
    (
        'Mouse inalámbrico sin respuesta',
        'Se cambiaron las pilas pero el puntero no se mueve.',
        (SELECT id FROM public.categories WHERE name = 'Boletería 1' LIMIT 1),
        'in_progress', 'low', v_creator_id,
        CASE WHEN v_tech_count > 0 THEN v_tech_ids[1 + (1 % v_tech_count)] ELSE NULL END,
        NULL, v_now - INTERVAL '8 hours', v_now - INTERVAL '4 hours', NULL
    ),

    -- 4 Abiertos (2 asignados y 2 sin asignar)
    (
        'Error al iniciar sesión en equipo de triaje',
        'El navegador muestra certificado vencido al abrir la intranet.',
        (SELECT id FROM public.categories WHERE name = 'Emergencias 2' LIMIT 1),
        'open', 'urgent', v_creator_id,
        CASE WHEN v_tech_count > 0 THEN v_tech_ids[1 + (0 % v_tech_count)] ELSE NULL END,
        NULL, v_now - INTERVAL '5 hours', v_now - INTERVAL '5 hours', NULL
    ),
    (
        'Pantalla táctil descalibrada',
        'Al tocar una opción se selecciona el botón de abajo.',
        (SELECT id FROM public.categories WHERE name = 'Odontología 1' LIMIT 1),
        'open', 'medium', v_creator_id,
        CASE WHEN v_tech_count > 0 THEN v_tech_ids[1 + (1 % v_tech_count)] ELSE NULL END,
        NULL, v_now - INTERVAL '3 hours', v_now - INTERVAL '3 hours', NULL
    ),
    (
        'Solicitar instalación de lector PDF',
        'Se requiere visor para abrir consentimientos firmados.',
        (SELECT id FROM public.categories WHERE name = 'Emergencias 1' LIMIT 1),
        'open', NULL, v_creator_id,
        NULL,
        NULL, v_now - INTERVAL '2 hours', v_now - INTERVAL '2 hours', NULL
    ),
    (
        'Falta tóner en impresora láser',
        'Las hojas salen con franjas grises en el borde derecho.',
        (SELECT id FROM public.categories WHERE name = 'Laboratorio 1' LIMIT 1),
        'open', NULL, v_creator_id,
        NULL,
        NULL, v_now - INTERVAL '1 hour', v_now - INTERVAL '1 hour', NULL
    );
END $$;

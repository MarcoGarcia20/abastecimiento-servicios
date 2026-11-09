--
-- PostgreSQL database dump
--

\restrict o9gHXY0WIqiF7xCJbBOltjxIKOVNAtaNIWPmhkATGdFauBPnxSjvr7Wa1Jrqt1E

-- Dumped from database version 17.11
-- Dumped by pg_dump version 17.11

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Data for Name: centro_costo; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.centro_costo (cod_centro_costo, descripcion) FROM stdin;
90211101	PLANTA DE TRATAMIENTO CURUMUY UBICADO: PIURA
90211212	POZO PACHITEA UBICADO: Piura
90211213	POZO SAN PEDRO UBICADO: Piura
90211214	POZO LOS ALGARROBOS UBICADO: Piura
90211215	POZO VICUS UBICADO: Piura
90212204	RESERVORIO URB. LOS JAZMINES PNP UBICADO:PIURA
90212205	RESERVORIO A.H. SANTA ROSA UBICADO:PIURA
90212211	RESERVORIO LOS ALGARROBOS
90214101	GASTOS GERENCIA DE INGENIERIA
90214201	GASTOS DE CONTROL OPERACIONAL 
90214301	GASTOS DE PROCESO DE SUPERVISION DE POZOS
90321109	CAMARA DE BOMBEO CONDOMINIO CATACAOS
\.


--
-- Data for Name: estado_vale; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.estado_vale (codigo, descripcion) FROM stdin;
0	EMITIDO
1	AUTORIZADO
2	CONSUMIDO
3	USADO
4	ANULADO
\.


--
-- Data for Name: zonal; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.zonal (id_zona, nom_zona) FROM stdin;
01	PIURA
02	CHULUCANAS
03	PAITA
04	SULLANA
05	TALARA
08	SECHURA
\.


--
-- Data for Name: localidad; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.localidad (id_localidad, nom_localidad, id_zona) FROM stdin;
01	ZONAL PIURA	01
02	 PIURA	01
03	 CATACAOS	01
04	 LAS LOMAS	01
05	 CASTILLA	01
07	ZONAL CHULUCANAS	04
08	 CHULUCANAS	04
09	 MORROPON	04
12	ZONAL PAITA	05
13	 PAITA	05
14	 AMOTAPE	05
15	 EL ARENAL	05
16	 COLAN	05
17	 LA HUACA	05
18	 TAMARINDO	05
19	 VICHAYAL	05
20	 VIVIATE	05
21	 PUEBLO NUEVO COLAN	05
22	 EL TAMBO	05
23	 MIRAMAR	05
24	 YACILA	05
27	ZONAL SULLANA	05
28	 SULLANA	05
30	 LANCONES	05
31	 MARCAVELICA	05
32	 QUERECOTILLO	05
33	 SALITRAL	05
36	ZONAL TALARA	05
37	 TALARA-PARIÑAS	05
38	 NEGRITOS	05
39	 MANCORA	05
40	 LOS ORGANOS	05
41	 EL ALTO	05
46	SEDE CENTRAL	01
47	ZONAL SECHURA	08
48	 SECHURA	08
49	 VICE	08
\.


--
-- Data for Name: proveedor; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.proveedor (cod_proveedor, razon_social) FROM stdin;
20100032458	GRIFOSA S.A.C.
20100075858	GRFO SAN INGNACIO SAC.
20102931387	GRIFO VIGMA SRL.
20102995946	GRIFO AVILA S.C.R.LTDA.
20172425632	GRIFOS MORI SOCIEDAD ANONIMA CERRADA.
\.


--
-- Data for Name: logis_contrato_vale; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.logis_contrato_vale (cod_contrato, ruc, monto_total, fecha_inicio, fecha_fin, observacion, estado) FROM stdin;
\.


--
-- Data for Name: logis_unidad_maquinaria; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.logis_unidad_maquinaria (codigo, descripcion, tipo_vehiculo, placa) FROM stdin;
1	UNIDAD DE PRUEBA	CAMIONETA	PRB-001
\.


--
-- Data for Name: persona; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.persona (codigo_persona, nombre, ap_paterno, ap_materno) FROM stdin;
1	PERSONA PRUEBA	SISTEMA	DEMO
\.


--
-- Data for Name: unidad_organizativa; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.unidad_organizativa (cod_uni_organizativa, unidad_organizativa, estado) FROM stdin;
0710	GERENCIA DE INGENIERIA	t
0790	SUBGERENCIA OBRAS	t
0791	SUBGERENCIA ESTUDIOS Y PROYECTOS	t
0792	SUBGERENCIA SUPERVISION DE OBRAS	t
0800	GERENCIA DE OPERACIONES	t
0810	JEFATURA ZONAL PIURA	t
0820	COORDINACION COMERCIAL PIURA	t
0826	EQUIPO FUNCIONAL PROCESO ATENCION AL CLIENTE PIURA	t
0830	DEPARTAMENTO ADMINISTRATIVO-PAITA	t
0840	COORDINACION OPERACION Y MANTENIMIENTO	t
\.


--
-- Data for Name: trabajador; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.trabajador (dni, codigo_persona, cod_estado, centro_costo, cod_uni_organizativa) FROM stdin;
99999999	1	t	90211101	0710
\.


--
-- Data for Name: logis_vales; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.logis_vales (codigo_vale, cod_zonal, cod_localidad, cod_proveedor, nrocontrato, cod_trabajador, fecha_emision, id_suministro, cantidad_emitida, precio, cod_centrocosto, codigo_unidad, estado_vale, observacion, fecha_consumo, cantidad_consumida, precio_real, importe, ticket, usuario, codigo_factura, observacion_anulacion, fecha_operacion_autorizacion, fecha_anulacion, estado_comprobante, estado) FROM stdin;
2026110001	01	02	20100032458	\N	99999999	2026-11-08 15:20:27.277874	COMB-001	10.00	18.50	90211101	1	0	Vale de prueba del servicio de registro	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	t
2026110002	01	02	20100032458	\N	99999999	2026-11-08 15:21:23.69648	COMB-001	10.00	18.50	90211101	1	3	Vale de prueba del servicio de registro	2026-11-08 15:53:13.394229	8.50	18.50	157.25	TCK-00125	\N	1054	\N	2026-11-08 15:53:13.394229	\N	t	t
2026110003	01	02	20100032458	\N	99999999	2026-11-08 16:05:54.244547	COMB-001	10.00	18.50	90211101	1	4	Vale de prueba para el servicio de anulación	\N	\N	\N	\N	\N	\N	\N	La unidad móvil no realizará el recorrido programado	\N	2026-11-08 16:06:47.062287	f	t
2026110004	01	05	20172425632	\N	99999999	2026-11-08 18:06:58.987198	COMB-002	12.00	12.13	90214301	1	3	PRUEBA FACTURA 1055 - VALE 1	2026-11-08 18:14:36.254199	10.00	12.30	123.00	TCK-0101	\N	1055	\N	2026-11-08 18:14:36.254199	\N	t	t
2026110005	01	05	20172425632	\N	99999999	2026-11-08 18:11:11.811595	COMB-002	15.00	12.30	90214301	1	3	Prueba factura 1055 - Vale 2	2026-11-08 18:15:10.401488	13.00	12.30	159.90	TCK-0102	\N	1055	\N	2026-11-08 18:15:10.401488	\N	t	t
2026110006	01	05	20172425632	\N	99999999	2026-11-08 18:12:03.298516	COMB-002	20.00	12.30	90214301	1	3	Prueba factura 1055 - Vale 3	2026-11-08 18:16:00.452799	18.00	12.30	221.40	TCK-0103	\N	1055	\N	2026-11-08 18:16:00.452799	\N	t	t
2026110007	01	05	20100075858	\N	99999999	2026-11-08 19:09:45.241825	COMB-001	12.00	18.50	90214101	1	3	CP01 - Vale A	2026-11-08 19:32:51.65003	10.00	18.50	185.00	TCK-0201	\N	1056	\N	2026-11-08 19:32:51.65003	\N	t	t
2026110008	01	05	20100075858	\N	99999999	2026-11-08 19:28:28.742791	COMB-002	15.00	12.30	90214101	1	3	CP01 - Vale B	2026-11-08 19:33:15.616977	13.00	12.30	159.90	TCK-0202	\N	1056	\N	2026-11-08 19:33:15.616977	\N	t	t
2026110009	01	05	20100075858	\N	99999999	2026-11-08 19:29:11.965677	COMB-001	10.00	18.50	90214101	1	4	CP01 - Vale C	\N	\N	\N	\N	\N	\N	\N	Anulación de prueba funcional CP-05: recorrido cancelado antes de la autorización.	\N	2026-11-08 19:38:37.149505	f	t
\.


--
-- Name: logis_unidad_maquinaria_codigo_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.logis_unidad_maquinaria_codigo_seq', 1, true);


--
-- Name: persona_codigo_persona_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.persona_codigo_persona_seq', 1, true);


--
-- PostgreSQL database dump complete
--

\unrestrict o9gHXY0WIqiF7xCJbBOltjxIKOVNAtaNIWPmhkATGdFauBPnxSjvr7Wa1Jrqt1E


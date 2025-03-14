import { type NextRequest, NextResponse } from "next/server";
import { generateText } from "ai";
import { createAzure } from "@ai-sdk/azure";
import { getServerSession } from "next-auth/next";
import authOptions from "@/app/api/auth/[...nextauth]/options";

// Lista de departamentos/secretarias para encaminhamento
const DEPARTMENTS = [
    "Secretaria Municipal de Infraestrutura Urbana e Obras",
    "Secretaria Municipal de Mobilidade e Trânsito",
    "Secretaria Municipal do Verde e do Meio Ambiente",
    "Secretaria Municipal de Segurança Urbana",
    "Secretaria Municipal de Habitação",
    "Secretaria Municipal de Saúde",
    "Secretaria Municipal de Educação",
    "Secretaria Municipal de Assistência e Desenvolvimento Social",
    "Secretaria Municipal de Cultura",
    "Secretaria Municipal de Esportes e Lazer",
    "SABESP - Companhia de Saneamento Básico",
    "ENEL - Distribuição de Energia",
    "SPTrans - Transporte Público",
    "CET - Companhia de Engenharia de Tráfego",
    "GCM - Guarda Civil Metropolitana",
    "Defesa Civil",
    "Ilume - Iluminação Pública",
    "Amlurb - Autoridade Municipal de Limpeza Urbana",
];

// Categorias de demandas
const CATEGORIES = [
    "Infraestrutura",
    "Mobilidade",
    "Meio Ambiente",
    "Segurança",
    "Habitação",
    "Saúde",
    "Educação",
    "Assistência Social",
    "Cultura",
    "Esporte e Lazer",
    "Água e Esgoto",
    "Energia Elétrica",
    "Transporte Público",
    "Trânsito",
    "Segurança Pública",
    "Emergência",
    "Iluminação Pública",
    "Limpeza Urbana",
];

// Configuração do provedor Azure OpenAI
const azureProvider = createAzure({
    baseURL: "https://ai-niass-sweden-central.openai.azure.com/openai/deployments",
    apiKey: process.env.AZURE_OPENAI_API_KEY || "",
    apiVersion: "2024-12-01-preview",
});

export async function POST(request: NextRequest) {
    const session = await getServerSession(authOptions);
    const isAuthenticated = !!session?.user;

    try {
        // Validação da chave de API
        if (!process.env.AZURE_OPENAI_API_KEY) {
            throw new Error("AZURE_OPENAI_API_KEY não está configurada.");
        }

        const { description, cellNumber, location } = await request.json();

        // Validações de entrada
        if (!description) {
            return NextResponse.json({ error: "Descrição da demanda é obrigatória" }, { status: 400 });
        }
        if (!location || typeof location.latitude !== "number" || typeof location.longitude !== "number") {
            return NextResponse.json({ error: "Localização inválida" }, { status: 400 });
        }

        // Construir o prompt para a IA
        const prompt = `
    Você é um assistente especializado em analisar demandas de cidadãos para a prefeitura de São Paulo.
    
    Analise a seguinte demanda e forneça:
    1. Uma interpretação clara do problema
    2. A categoria mais adequada entre: ${CATEGORIES.join(", ")}
    3. Os departamentos responsáveis entre: ${DEPARTMENTS.join(", ")}
    4. Uma prioridade estimada (baixa, média, alta ou crítica)
    
    Demanda do cidadão: "${description}"
    Localização: Latitude ${location.latitude}, Longitude ${location.longitude}
    Número do Bloco: ${cellNumber}
    
    Responda no seguinte formato:
    
    INTERPRETAÇÃO:
    [Sua interpretação clara e concisa do problema]
    
    CATEGORIA:
    [Uma única categoria principal]
    
    DEPARTAMENTOS:
    [Lista de até 3 departamentos responsáveis, separados por vírgula]
    
    PRIORIDADE:
    [baixa, média, alta ou crítica]
    
    JUSTIFICATIVA:
    [Breve justificativa para a classificação e prioridade]
    `;

        // Chamar a API da Azure OpenAI usando o modelo o3-mini
        const result = await generateText({
            model: azureProvider("o3-mini"),
            prompt: prompt,
            temperature: 0.3, // Baixa temperatura para respostas mais consistentes
            maxTokens: 5000,
        });

        // Processar a resposta da IA
        const analysis = result.text;

        // Extrair informações da resposta
        const categoryMatch = analysis.match(/CATEGORIA:\s*([^\n]+)/);
        const departmentsMatch = analysis.match(/DEPARTAMENTOS:\s*([^\n]+)/);
        const priorityMatch = analysis.match(/PRIORIDADE:\s*([^\n]+)/);

        const category = categoryMatch ? categoryMatch[1].trim() : "Não classificado";
        const departmentsText = departmentsMatch ? departmentsMatch[1].trim() : "";
        const targetDepartments = departmentsText
            .split(",")
            .map((dept) => dept.trim())
            .filter((dept) => dept.length > 0)
            .slice(0, 3); // Limita a 3 departamentos
        const priority = priorityMatch
            ? (priorityMatch[1].trim().toLowerCase() as "baixa" | "média" | "alta" | "crítica")
            : "média";

        // Resposta estruturada
        return NextResponse.json({
            analysis,
            category,
            targetDepartments,
            priority,
        });
    } catch (error) {
        console.error("Erro ao analisar demanda:", error);
        if (error instanceof Error && error.message.includes("Azure")) {
            return NextResponse.json({ error: "Erro na API do Azure OpenAI" }, { status: 502 });
        }
        return NextResponse.json(
            { error: "Erro ao processar a demanda. Por favor, tente novamente." },
            { status: 500 }
        );
    }
}
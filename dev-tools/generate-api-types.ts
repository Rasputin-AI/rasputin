import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { TypeScriptToTypeBox } from '@sinclair/typebox-codegen/typescript';
import {
	ModuleKind,
	ModuleResolutionKind,
	Node,
	Project,
	ScriptTarget,
	type SourceFile,
	type Type,
	type TypeAliasDeclaration,
} from 'ts-morph';

const sourceDirectory = 'packages/~db/schemas';
const dataTypesDirectory = 'packages/~core/data-types';
const constantsDirectory = 'packages/~core/constants';
const targetFile = 'apps/api/generated/schemas.ts';
const combinedTypesFile = join(sourceDirectory, '_combined.ts');

const project = new Project({
	compilerOptions: {
		moduleResolution: ModuleResolutionKind.Bundler,
		module: ModuleKind.ESNext,
		target: ScriptTarget.ESNext,
		strict: true,
		esModuleInterop: true,
		skipLibCheck: true,
	},
});

project.addSourceFilesAtPaths([
	join(sourceDirectory, '**/*.ts'),
	join(dataTypesDirectory, '**/*.ts'),
	join(constantsDirectory, '**/*.ts'),
]);

const combinedFile = project.createSourceFile(combinedTypesFile, '', { overwrite: true });

const seenTypes: Set<string> = new Set();
const dependencyGraph: Map<string, Set<string>> = new Map();
const declarationMap: Map<string, string> = new Map();

function addDeclarationToGraph(name: string, declarationText: string, dependencies: Set<string>) {
	if (!dependencyGraph.has(name)) {
		dependencyGraph.set(name, new Set());
	}
	dependencies.forEach((dep) => dependencyGraph.get(name)?.add(dep));
	declarationMap.set(name, declarationText);
}

function extractDependencies(node: Node): Set<string> {
	const dependencies = new Set<string>();
	node.forEachDescendant((descendant) => {
		if (Node.isIdentifier(descendant)) {
			dependencies.add(descendant.getText());
		}
	});
	return dependencies;
}

function resolveConstTypeofIdentifier(name: string, project: Project): string | null {
	for (const sourceFile of project.getSourceFiles()) {
		for (const decl of sourceFile.getVariableDeclarations()) {
			if (decl.getName() !== name) continue;
			const initializer = decl.getInitializer();
			if (!initializer) continue;
			const resolved = stringifyResolvedType(initializer.getType(), initializer);
			if (!/\btypeof\s+[A-Za-z_$]/.test(resolved)) {
				return resolved;
			}
		}
	}
	return null;
}

function substituteUnresolvedTypeof(text: string, context: Node): string {
	const project = context.getProject();
	let previous = '';
	let current = text;
	while (previous !== current) {
		previous = current;
		current = current.replace(/\btypeof\s+([A-Za-z_$][\w$]*)/g, (match, name: string) => {
			return resolveConstTypeofIdentifier(name, project) ?? match;
		});
	}
	return current;
}

function stringifyResolvedType(type: Type, context: Node): string {
	if (type.isUnion()) {
		return type
			.getUnionTypes()
			.map((member) => stringifyResolvedType(member, context))
			.join(' | ');
	}

	if (type.isStringLiteral()) {
		return JSON.stringify(type.getLiteralValue());
	}

	if (type.isNumberLiteral()) {
		return String(type.getLiteralValue());
	}

	if (type.isBooleanLiteral()) {
		return type.getLiteralValue() ? 'true' : 'false';
	}

	const apparentType = type.getApparentType();
	if (apparentType.isStringLiteral()) {
		return JSON.stringify(apparentType.getLiteralValue());
	}
	if (apparentType.isNumberLiteral()) {
		return String(apparentType.getLiteralValue());
	}
	if (apparentType.isBooleanLiteral()) {
		return apparentType.getLiteralValue() ? 'true' : 'false';
	}

	return type.getText(context);
}

function getTypeAliasDeclaration(typeAlias: TypeAliasDeclaration): string {
	const typeNodeText = typeAlias.getTypeNode()?.getText() ?? '';

	if (typeNodeText.includes('typeof')) {
		const name = typeAlias.getName();
		const resolvedType = substituteUnresolvedTypeof(
			stringifyResolvedType(typeAlias.getType(), typeAlias),
			typeAlias,
		);

		if (/\btypeof\s+[A-Za-z_$]/.test(resolvedType)) {
			throw new Error(
				`Could not fully resolve type alias "${name}" (${typeNodeText}). Resolved to: ${resolvedType}`,
			);
		}

		return `export type ${name} = ${resolvedType}`;
	}

	return typeAlias.getText();
}

function processDeclarations(sourceFile: SourceFile) {
	sourceFile.getEnums().forEach((enumDecl) => {
		const name = enumDecl.getName();
		if (seenTypes.has(name)) return;
		seenTypes.add(name);
		addDeclarationToGraph(name, enumDecl.getText(), extractDependencies(enumDecl));
	});

	sourceFile.getTypeAliases().forEach((typeAlias) => {
		const name = typeAlias.getName();
		if (seenTypes.has(name)) return;
		seenTypes.add(name);
		addDeclarationToGraph(name, getTypeAliasDeclaration(typeAlias), extractDependencies(typeAlias));
	});

	sourceFile.getInterfaces().forEach((interfaceDecl) => {
		const name = interfaceDecl.getName();
		if (seenTypes.has(name)) return;
		seenTypes.add(name);
		addDeclarationToGraph(name, interfaceDecl.getText(), extractDependencies(interfaceDecl));
	});

	sourceFile.getClasses().forEach((classDecl) => {
		const name = classDecl.getName();
		if (name && !seenTypes.has(name)) {
			seenTypes.add(name);
			addDeclarationToGraph(name, classDecl.getText(), extractDependencies(classDecl));
		}
	});
}

function resolveOrder(): string[] {
	const resolved = new Set<string>();
	const sorted: string[] = [];

	function visit(node: string) {
		if (resolved.has(node)) return;
		const dependencies = dependencyGraph.get(node);
		if (dependencies) {
			dependencies.forEach((dep) => {
				if (dep !== node && dependencyGraph.has(dep)) {
					visit(dep);
				}
			});
		}
		resolved.add(node);
		sorted.push(node);
	}

	Array.from(dependencyGraph.keys()).forEach(visit);
	return sorted;
}

project.getSourceFiles().forEach((sourceFile: SourceFile) => {
	const filePath = sourceFile.getFilePath();
	if (filePath.includes(dataTypesDirectory)) {
		processDeclarations(sourceFile);
	}
});

project.getSourceFiles().forEach((sourceFile: SourceFile) => {
	const filePath = sourceFile.getFilePath();
	if (filePath.includes(dataTypesDirectory)) return;

	const fileName = sourceFile.getBaseName();
	if (fileName === 'index.ts') return;

	processDeclarations(sourceFile);
});

const sortedOrder = resolveOrder();
sortedOrder.forEach((name) => {
	if (declarationMap.has(name)) {
		combinedFile.addStatements(declarationMap.get(name)!);
	}
});

combinedFile.saveSync();

const file = Bun.file(combinedTypesFile);
const inputCode = await file.text();

let output = TypeScriptToTypeBox.Generate(inputCode);
output = output
	.replace('RecordIdString = <T extends TSchema>', 'RecordIdString = <T extends TLiteral>')
	.replaceAll('Type.', 't.')
	.replace('import { Type,', 'import { Type as t,')
	.replace(
		"import { Type as t, Static } from '@sinclair/typebox'",
		"import { Type as t, type Static } from '@sinclair/typebox'",
	);

// Elysia unwraps TypeBox schemas through TImport, which loses TRecursive's self type.
// Preserve its inferred static type while retaining the complete runtime schema.
const generatedFile = project.createSourceFile(targetFile, output, { overwrite: true });
for (const declaration of generatedFile.getVariableDeclarations()) {
	const initializer = declaration.getInitializer();
	if (
		!Node.isCallExpression(initializer) ||
		initializer.getExpression().getText() !== 't.Recursive'
	)
		continue;
	const name = declaration.getName();
	const recursiveName = `${name}Recursive`;
	const exported = declaration.getVariableStatementOrThrow().isExported() ? 'export ' : '';
	declaration
		.getVariableStatementOrThrow()
		.replaceWithText(
			`const ${recursiveName} = ${initializer.getText()};\n${exported}const ${name} = t.Unsafe<Static<typeof ${recursiveName}>>(${recursiveName});`,
		);
}

await Bun.write(targetFile, generatedFile.getFullText());
rmSync(combinedTypesFile);
console.log('API types generated at apps/api/generated/schemas.ts');

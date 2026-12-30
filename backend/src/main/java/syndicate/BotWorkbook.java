package syndicate;

import java.io.*;
import java.util.*;
import java.util.zip.*;

final class BotWorkbook {
    private static void entry(ZipOutputStream zip,String name,String body)throws IOException {
        zip.putNextEntry(new ZipEntry(name));
        zip.write(body.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        zip.closeEntry();
    }
    static byte[] xlsx(List<List<String>> rows){
        var bytes=new ByteArrayOutputStream();
        try(var zip=new ZipOutputStream(bytes)){
            entry(zip,"[Content_Types].xml","""
                <Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
                <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
                <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
                <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>""");
            String rel="""
                <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
                <Relationship Id="r1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/%s" Target="%s"/></Relationships>""";
            entry(zip,"_rels/.rels",rel.formatted("officeDocument","xl/workbook.xml"));
            entry(zip,"xl/_rels/workbook.xml.rels",rel.formatted("worksheet","worksheets/sheet1.xml"));
            entry(zip,"xl/workbook.xml","""
                <workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
                <sheets><sheet name="Roster" sheetId="1" r:id="r1"/></sheets></workbook>""");
            var sheet=new StringBuilder("<worksheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\"><sheetData>");
            for(var row:rows){
                sheet.append("<row>");
                for(String cell:row)sheet.append("<c t=\"inlineStr\"><is><t>").append(cell.replace("&","&amp;").replace("<","&lt;").replace(">","&gt;")).append("</t></is></c>");
                sheet.append("</row>");
            }
            entry(zip,"xl/worksheets/sheet1.xml",sheet.append("</sheetData></worksheet>").toString());
        } catch(IOException e){throw new UncheckedIOException(e);}
        return bytes.toByteArray();
    }
}

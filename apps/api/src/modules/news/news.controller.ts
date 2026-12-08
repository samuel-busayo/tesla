import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { NewsService } from './news.service';

@ApiTags('news')
@Public()
@Controller('news')
export class NewsController {
  constructor(private readonly newsService: NewsService) {}

  @Get()
  @ApiOperation({ summary: 'List published platform news and research articles' })
  list(
    @Query('category') category?: string,
    @Query('search') search?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.newsService.listPublished(category, search, Number(page) || 1, Number(limit) || 20);
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Get news article detail by slug' })
  getOne(@Param('slug') slug: string) {
    return this.newsService.getBySlug(slug);
  }
}

